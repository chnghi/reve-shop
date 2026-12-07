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
        CATEGORIES: 'reve_admin_categories',
        TOPPINGS: 'reve_admin_toppings',
        COMBOS: 'reve_combos',
        BRANCHES: 'reve_admin_branches_v2',
        CUSTOMERS: 'reve_customers',
        VOUCHERS: 'reve_vouchers',
        FLASH_SALES: 'reve_flash_sales',
        LOYALTY_GIFTS: 'reve_loyalty_gifts',
        LOYALTY_CONFIG: 'reve_loyalty_config',
        LOYALTY_TRANSACTIONS: 'reve_loyalty_transactions',
        SUPPLIERS: 'reve_suppliers',
        EMPLOYEES: 'reve_employees',
        WORK_SHIFTS: 'reve_work_shifts',
        ATTENDANCE: 'reve_attendance',
        PRICING_BOOKS: 'reve_price_books',
        PRICING_MATRIX: 'reve_price_matrix',
        PRICING_HISTORY: 'reve_pricing_history',
        INVENTORY: 'reve_inventory',
        INVENTORY_BRANCH: 'reve_branch_inventory',
        PURCHASE_ORDERS: 'reve_purchase_orders',
        STOCK_TRANSFERS: 'reve_stock_transfers',
        STOCK_AUDITS: 'reve_stock_audits',
        INVENTORY_BATCHES: 'reve_inventory_batches',
        RECIPES: 'reve_recipes',
        MOVEMENTS: 'reve_stock_movements',
        SETTINGS: 'reve_settings',
        ADMIN_USERS: 'reve_admin_users',
        CURRENT_ADMIN: 'reve_admin_current_user',
        AUDIT_LOGS: 'reve_audit_logs',
        COSTS_MASTER: 'reve_costs_master',
        OPERATING_EXPENSES: 'reve_operating_expenses',
        BI_REPORTS_MASTER: 'reve_bi_reports_master',
        DSS_ACTIONS: 'reve_dss_actions',
        ROLE_PERMISSIONS: 'reve_role_permissions_v2'
    };

    let _biMasterMemoryCache = null;

    // Refresh only the packaged supplier catalog and matching packaged purchase orders.
    const FE_DATA_SYNC_VERSION = '20261202_supplier_catalog_v3';
    const DATA_VERSION_KEY = 'reve_admin_data_version_v2';
    const SUPPLIER_SYNC_BACKUP_KEY = 'reve_admin_supplier_sync_backup_v3';
    const KNOWN_SUPPLIER_SNAPSHOTS = new Set(["018e4c6865d5c9353406dd02ac1ece05134d4fbcd009f972bb8ffa69fa71de00","4f857b733a83af5d2e84e02884a24313bc3f085bd0ff7cb865543fc3370aa1bb","442fa14dfdb0aa7688aba0f14b06765975b0f5bd7ae3fe3bf9c28de34648a81f","4e5437a6dcc5de96515f8ba0299fe8a402ac2e6981ac2a174971bbbc892035c1","005cbcd5d0e3deab1f4aae356cf69b9519b4dcdc9f698e1542ce1791ca483353","93ec3432a8182501b49f5cc3cfabfe437a1a78cf56bd5859b53a2801490921bd","1c50d9c6a004794d5a231e7acdf0a2d7d39fc5fb7c3eee2dc3818d150b1eb608","a4f6ea9ab102cbeeb484bc9cd9723cc4ebd453ce7866e15c885332f7221c80ea","8d2e4f5b0cc6ba71d3210612b67a6ebb90f576a0f0c4871b7af8ee706a00b169","2f230f2e7d6bbce02e50efd5f15ee3ea8acf73736001ee377be9e6c3a6ae1eec"]);
    const KNOWN_PO_SNAPSHOTS = new Set(["0e529a0e4e9335e2e0225d54809a1e691c199c6c8fda627b6b0747b77a3fd5e5","5cc228bdd959cfad209ceb9cde773287bb7c6bce6bad5ffc922bb268b041e0ac","de01c66b289f461c01881af16072860aa00da9129bca3d8fa4de6aef2d59a226","f8f42f63fdfe4d1c48c2b285be99bbd45048a96ba7dab02bd143e90808d277db","c2bc5a20a5f86522388e4603d776375d34147174e9dff0892da7125822da36fa","a9b64ea3a69faff2e21a8f420107811a36ccea3534974298f869c3509a9faf53","3937a4c04155548d3124a9276449e36a45aa050038d8d6e5b3a369dccff18eb6","52dadc3485eddcbd15ae5d6743c4c62b66bfbe53c7af84fd84aca675143fb496","c55017dc28805ff21a531e8f3a6687f6ee1c4bb9fac394104e0e4064f08d078f","002f2b1e0d8c5b50b09206725a42c31756f314f04258a1387606a0b463de2415","2142bdd3100b76484efbfb8880d7aecfb7d0b7fe2f16fabde5e04de7c7f9baf0","4c96f78e920451faa92b01af097c62b6ca7e64c6294c78089f7bf41572f6e7bc","792f81a392bf41de502105f28bbf9f000e0080438f23685fc7a7f0bc3ac7cf1e","bd7d42f036216f30e607c52c837ff4d8500dbb9de7299944364c1b6613874e70","9843b796603913cd42ae641133a2f3f652f0f7e0c67a2cf8b665cd91babdcfee","dd54cd4053b7c6ee3aec2a22bdd463e339631c244c97913140e22450013b90da","f692227dd4fcf6282c403ae76bb916bb73db4a952f086354e175ad7a7343de89","98002b84b10c3ae7525c86cbe24d2ce23de8b5881d822da68cd3a7bff576cbfe","6143bafe60dc17d7f96a39e1cc48e7581a764e97a31dcc89efc43dddbcb2a390","841777bc3c31fe148c0463bca945cfcf12e9eb7d11a9c488440c00dd6252084b","99725ad7b29da4a7ec29999ca5453521b4211cb761e1fbfa1fb1f8ba9f666e65","89e2ca0b24bf03f74f891496033f106fbb7609926fea15381b6a54627440eabe","3dd0d69204509b85926b2000a5580c8292ec706a5775f83c3b3508ce476431e3","45c0f1a7fa6e07c9614be720191e3a713a24beb4c696a9a9b3211122ac2852fb","7957fca808c582453d4533ea1bd3fd139887b1988493859a62edb6da2c37feba","7f3012ea353e4e1fc93b635b4a6d417c7a4233dd8ddea1d1a6e5116c77ebedf8","7c632ad512ce19284564bb5a57f0beaab061e39e712de327e24e3f0e9a9b1b79","fb97d5c6ce37e6f51c3f62b4b0210f7c3aa0cc9392128f3dae2b3ff1d7844d3c","1c4d45c986cbdb077ebcb7c9d6b946ffef25ae74d419960a753c2e20f9f462db","980f89b70f7f4b0c5824b4a7f2def7904d9c0d886e32fcf814e7295ce2aad4cb","ac5bf0393776cea095190b108b7f9d0469eeac2279afea6659e919630fdd1c64","e8a2a7ec541cea103723876f67cec1fa13bbca0052cb0184c9a209bfb2d20354","32d79196678abb13335001675e5255ccc0f055aee2d6b6f4a69c95b2e273edac","a488b7672c8b4be92683c5edb4fe413614d0189dba98866a79554cc06fcedb9e","0499347c3a8bc219bfe7161fc21241bd11c8c37f90c5e0ae2713fd5e7599ab0c","38c61270d32b0d002731ce00f6c7ce2b88ccba277194f31a5f841a0e1d16d3c8","ae571a7b2a1e40e99b35b0522f1b652a9e97254f8922df0906d9a05b1d371c9e","5c87d073046ecc8d4e3368a0f794aff0a31db339f24c1160d9f872f5421bb182","d072722c0b7f1a55059c11f72035a3662ca31efdc151c26ebfe9d92dab1ba2c2","eb922a98a7b7841e1feeacfbc586badd3556522eafc91daa0ca3c446994d5c01","ab28475bc3a0fbbf1e00bcba48182a19eca8e73286b4b17fe6bfe24949180544","a355197721ef2b4025375546bc2bd18f65067c068ebebf129b5f4c0bb0fa24a8","2e46629179c73a1a5fb768f082421357d6742a5d55850ad7f8e854a8d35261b9","51d8ca5ab0af109853b72cf5f65e4157944920d572a9706fd749a7ea37d7106d","524bcda8286eb050bd68c3748afb9365d0d3f38329a61cfa1b8768ef8eb410bb","bca922b41c93fadb10fdb7c56e53bf846587f9ca624e5cc4fd05d75a25e75047","d38167ee5bba0aaf804e4b0024f2cdb14dac7a81c328439cdf704ca0b4af7c0a","9c28f126b81eee6ea4be3bc48149c8e061a8088843b569e28496b372403c3a33","a7ca5327b6ce9cf51738727162e5980e9afd58ce3765fbf83e978f744743429e","99a8f6fe5a6fbe3d98185b66b4985dc99999487f3a1204c763fdda724655d1b8","38d33089d0c21c1e5e198ee3090dc28f78887292d3183c9d5ea8cc0793e29fba","708def0931feed22ae1952dc5f3f530a0acef92507aaf7804ebb3728ee389c32","c44d47233d87507f9a0735a9dbcfbf6796bdc83fac525ed0b919a25b9d4ed2c8","e1ae7bd6f6a4ff0f66fedbcd167ee1bd83e5d225830accc042e6238a9c0af07b","7e74357e0ca668848728cea17165a2a64ecc405d86ea4ba0c2ab5962b6520440","aa3eedc9d30ea9af70aea9771c62289e7ff6028bf76e2a30acc5ee247a7b6a0e","d0c99a49293fe325e68c5aa070d65bc9261ebd168b0f5ebc39b2e81936e6a2cc","8877008316a947f420e614bfd946ec8d6e75609c83cf827f5acdcb0021cd1e57","42462903cf42c8976b7e02ed758f3d334560b6b1563506263b17479700cdc477","7351c5ab45972ebae73d62e29430ba29c9b8e7226881b991b7a855c0983f5994"]);
    const KNOWN_CONTACT_VALUES = new Set(["fdcf66baac1cc6ab6c131a10ef47a7440bf3a66d722992d9f28158ad458cc871","dcb6e2adc4fb335166ece740c5f32b1c9ece349ad93d8deeafa77f9474e6dfa8","4d32b0688c3abb5817e1ae7f1037a78b62f4a6abf2992a118d8966c03019f4a3","cb0370439727036f395d81a64bfe8027767ee16e87f9a66bf074806e89aa5006","563177a5bcb26898b67ea09e1c15bd17389f3c4ef106d9e2b2322b7c0067d214","d175dd18882797b30a547f9d622cace677cde1cf2c66d72b6af5c8ff4811b790","eca57dbc09b3630530cca710631cc4328c5aa374625595f1233442a30c4e7f6d","517b3301aefe71daf3ad0bab19f49192ae80a78ee9bb941ca103b88ca884dea2","bfd985e74ee47b299bb6e483e961179aceef503d9b8546dffea3a74a7a0361df","09337cfbb4c1b6446b049e903b1e0b2059a47b86ecb3ae898fb00a460a9db56a","5998aa95b9343881fb85a1f9609553ec1a67adeb4bb61b4ead2c117c31400c08","93a532309836c650ff9bc4fee0e642c9143f7f1f9f156cc2d99456452a8504df","67f4c33012c4885b628b951bdd7186ab378e5d36625243b6707dd33f06edf748","3fb81beed40198895c4f1ee1e7a8e6aefa3ac08e3560b2c5022c45dc8d2adb67","1f00b82fecb058a3a27ee170ce0d354e55976e33c52359d01982f896dac1a845","e528a4dcf790a391c0449c31acaebda067dfec4044bd149066592e682f5a6d8a","2fac5a341e09fba6093402185f03541356b8aae43d3573bc06b7596bf487c46c","1de9e43dc0842bb524d018891add1254eb6c73961227bade04b8f83e8bbdf616","211f9bef13f7d7ed01f235748b09d440a1d114559443f604c0c19a1fe4236369","b4e7d92ed75846a556e2c16cef1620b4089f00c3f07feada7f0b6ff22e2cb83f","babe055c047f89aafd3ff54276916884bdea78e631c0ae238d86fcfbd671df78","11d1619bda684f7598c05d0024d116e05dd55cddf7f798ccb719a1daf55ff69e","dbf09601d12c154a01659f2c8f8bbdfde241b5de4c62d93d92d04493a928d73c","89c204547465aeba1b977f8dc830ccce94ec2460d35189747166e6ea96207671","2e08b31602faacc0a8ce5a378d1a004473316ad2a74954b06b285719cb662f49","52ad4f185a8e18b6c16371a08c7e67d50353dde8e3609ca2fbe41480891c2653","9b6ede69028708ae73174a67567ff136861ae4b08e6a70dfab648c7f18bff6e2","32786bd09425d86c0bfd102122d8abc88d0f50f305ab0eea5e0e28c8ccd67e07","c97a3c8ba18d606fe2d1aa1d69a7d75f227f5e1e5ba41c251783edc2339a3bef","048c0b0453b46c1709d2c164fb065298722c8d7bf5780e2d2409edbf87767365","67d2c2cc021a4e50f16019c3882f474b9dc8bf280e2439fbf1fe6fe0c1c1c81e","b17b1c00425dd68a04f5f903a914323071cb187de679a4ee39ca08770d198043","c0015528469e8a084f770a5a59d8ac76d2b0d6c3ecdf32e3f0de06b2a1ebc86d","a74ad2e547028dc16955fd86ea2d9490363436e582e39da13da6a16373a7a124","7b9963c2b8edba38012e6673e906f6346684a5812c0e0410de13d56d89ecb97c","0e6d63e3eebe95a3c78d4bc9fd09363bf01c707fdc34970a6ae1a8420b8c6a47"]);
    const RETIRED_SUPPLIER_CODES = new Set(['SUP-SYRUP-05', 'SUP-EQ-06']);
    const PREVIOUS_SUPPLIER_CODES = {1:'SUP-COFFEE-01',2:'SUP-TEA-02',3:'SUP-MILK-03',4:'SUP-PKG-04'};
    let _supplierCacheSyncPromise = null;
    function stableCacheJSON(value) {
        return JSON.stringify(value, (_key,item) => item && typeof item === 'object' && !Array.isArray(item)
            ? Object.keys(item).sort().reduce((out,key) => {out[key]=item[key];return out;}, {}) : item);
    }
    async function cacheSnapshotDigest(value) {
        const bytes = new TextEncoder().encode(stableCacheJSON(value));
        const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
        return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
    }
    async function ensureSyncedDataCacheVersion() {
        if (localStorage.getItem(DATA_VERSION_KEY) === FE_DATA_SYNC_VERSION) return;
        if (_supplierCacheSyncPromise) return _supplierCacheSyncPromise;
        _supplierCacheSyncPromise = (async () => {
            const [supplierResponse, inventoryResponse] = await Promise.all([
                fetch('/admin/data/suppliers_master.json', {cache:'no-store'}),
                fetch('/admin/data/inventory_master.json', {cache:'no-store'})
            ]);
            if (!supplierResponse.ok || !inventoryResponse.ok) throw new Error('Không tải được danh mục nhà cung cấp mới.');
            const suppliers = await supplierResponse.json(), inventory = await inventoryResponse.json();
            if (!Array.isArray(suppliers) || suppliers.length !== 4 || !Array.isArray(inventory.purchase_orders) ||
                suppliers.some(s=>RETIRED_SUPPLIER_CODES.has(s.code))) throw new Error('Danh mục nhà cung cấp không hợp lệ.');
            const before = {
                suppliers:localStorage.getItem(STORAGE_KEYS.SUPPLIERS),
                purchaseOrders:localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS),
                version:localStorage.getItem(DATA_VERSION_KEY)
            };
            const cachedSuppliers = before.suppliers === null ? [] : JSON.parse(before.suppliers);
            const cachedOrders = before.purchaseOrders === null ? null : JSON.parse(before.purchaseOrders);
            if (!Array.isArray(cachedSuppliers) || cachedOrders !== null && !Array.isArray(cachedOrders))
                throw new Error('Cache cần được kiểm tra trước khi đồng bộ.');
            const mergedSuppliers = [];
            const contacts = ['contact_name','phone','email','address'];
            for (const source of suppliers) {
                const previous = cachedSuppliers.find(s=>String(s.id)===String(source.id));
                if (!previous) {mergedSuppliers.push(source);continue;}
                if (![source.code,PREVIOUS_SUPPLIER_CODES[source.id]].includes(previous.code))
                    throw new Error('Mã nhà cung cấp cục bộ trùng ID với danh mục mới; dữ liệu được giữ nguyên.');
                if (KNOWN_SUPPLIER_SNAPSHOTS.has(await cacheSnapshotDigest(previous))) {
                    mergedSuppliers.push(source);
                } else {
                    // Preserve local business edits; replace only the old packaged contact values.
                    const merged = {...source,...previous,code:source.code};
                    for (const key of contacts) {
                        if (KNOWN_CONTACT_VALUES.has(await cacheSnapshotDigest(previous[key] ?? ''))) merged[key]=source[key];
                    }
                    mergedSuppliers.push(merged);
                }
            }
            for (const supplier of cachedSuppliers) {
                if (RETIRED_SUPPLIER_CODES.has(supplier.code)) continue;
                if (!suppliers.some(s=>String(s.id)===String(supplier.id))) mergedSuppliers.push(supplier);
            }
            const sourceOrders = new Map(inventory.purchase_orders.map(po=>[po.po_code,po]));
            const mergedOrders = cachedOrders === null ? inventory.purchase_orders : await Promise.all(cachedOrders.map(async po=>{
                const source = sourceOrders.get(po.po_code);
                return source && KNOWN_PO_SNAPSHOTS.has(await cacheSnapshotDigest(po)) ? source : po;
            }));
            if (localStorage.getItem(STORAGE_KEYS.SUPPLIERS) !== before.suppliers ||
                localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) !== before.purchaseOrders ||
                localStorage.getItem(DATA_VERSION_KEY) !== before.version)
                throw new Error('Cache vừa được cập nhật ở phiên khác; dữ liệu được giữ nguyên. Vui lòng tải lại.');
            const restore = (key,value) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key,value);
            // Keep a private recovery copy before changing the two related caches.
            if (!localStorage.getItem(SUPPLIER_SYNC_BACKUP_KEY)) localStorage.setItem(SUPPLIER_SYNC_BACKUP_KEY,JSON.stringify(before));
            try {
                localStorage.setItem(STORAGE_KEYS.SUPPLIERS,JSON.stringify(mergedSuppliers));
                localStorage.setItem(STORAGE_KEYS.PURCHASE_ORDERS,JSON.stringify(mergedOrders));
                localStorage.setItem(DATA_VERSION_KEY,FE_DATA_SYNC_VERSION);
            } catch (error) {
                restore(STORAGE_KEYS.SUPPLIERS,before.suppliers);
                restore(STORAGE_KEYS.PURCHASE_ORDERS,before.purchaseOrders);
                restore(DATA_VERSION_KEY,before.version);
                throw error;
            }
        })();
        try {await _supplierCacheSyncPromise;} finally {_supplierCacheSyncPromise=null;}
    }

    // Quy trình trạng thái đơn hàng chuẩn (FE-05A)
    const ORDER_STATUSES = [
        'Chờ xác nhận',
        'Đã xác nhận',
        'Đang chuẩn bị',
        'Đang giao hàng',
        'Hoàn tất',
        'Đã hủy'
    ];

    // Định dạng màu sắc và nhãn theo trạng thái đơn hàng (Đồng bộ 6 trạng thái)
    const STATUS_MAP = {
        'Chờ xác nhận': { label: 'Chờ xác nhận', badgeClass: 'badge-pending', color: '#B26A00', bg: '#FFF8E1' },
        'Đang xử lý': { label: 'Chờ xác nhận', badgeClass: 'badge-pending', color: '#B26A00', bg: '#FFF8E1' },
        'Đã xác nhận': { label: 'Đã xác nhận', badgeClass: 'badge-confirmed', color: '#0277BD', bg: '#E1F5FE' },
        'Đang chuẩn bị': { label: 'Đang chuẩn bị', badgeClass: 'badge-preparing', color: '#7B1FA2', bg: '#F3E5F5' },
        'Đang giao': { label: 'Đang giao hàng', badgeClass: 'badge-shipping', color: '#E65100', bg: '#FFE0B2' },
        'Đang giao hàng': { label: 'Đang giao hàng', badgeClass: 'badge-shipping', color: '#E65100', bg: '#FFE0B2' },
        'Hoàn tất': { label: 'Hoàn tất', badgeClass: 'badge-completed', color: '#2E7D32', bg: '#E8F5E9' },
        'Hoàn thành': { label: 'Hoàn tất', badgeClass: 'badge-completed', color: '#2E7D32', bg: '#E8F5E9' },
        'Đã hủy': { label: 'Đã hủy', badgeClass: 'badge-cancelled', color: '#C62828', bg: '#FFEBEE' }
    };

    // Định dạng màu sắc và nhãn theo trạng thái thanh toán (FE-05A & FE-05A.4)
    const PAYMENT_STATUS_MAP = {
        'Chưa thanh toán': { label: 'Chưa thanh toán', badgeClass: 'badge-pay-unpaid' },
        'Chờ xác nhận thanh toán': { label: 'Chờ xác nhận thanh toán', badgeClass: 'badge-pay-waiting' },
        'Đã thanh toán': { label: 'Đã thanh toán', badgeClass: 'badge-pay-paid' },
        'Thanh toán thất bại': { label: 'Thanh toán thất bại', badgeClass: 'badge-pay-failed' },
        'Chờ hoàn tiền': { label: 'Chờ hoàn tiền', badgeClass: 'badge-pay-waiting' },
        'Hoàn tiền một phần': { label: 'Hoàn tiền một phần', badgeClass: 'badge-pay-partial' },
        'Đã hoàn tiền': { label: 'Đã hoàn tiền', badgeClass: 'badge-pay-refunded' },
        'Chưa xác định': { label: 'Chưa xác định', badgeClass: 'badge-pay-unknown' }
    };

    // Chuẩn hóa trạng thái đơn hàng (Tương thích dữ liệu cũ & enum PostgreSQL)
    function normalizeOrderStatus(status) {
        if (!status) return 'Chờ xác nhận';
        const upper = String(status).trim().toUpperCase();
        if (upper === 'PENDING' || upper === 'PENDING_CONFIRM' || upper === 'NEW' || status === 'Đang xử lý') return 'Chờ xác nhận';
        if (upper === 'CONFIRMED') return 'Đã xác nhận';
        if (upper === 'PREPARING' || upper === 'PROCESSING') return 'Đang chuẩn bị';
        if (upper === 'SHIPPING' || upper === 'DELIVERING' || status === 'Đang giao') return 'Đang giao hàng';
        if (upper === 'COMPLETED' || upper === 'DONE' || status === 'Hoàn thành') return 'Hoàn tất';
        if (upper === 'CANCELLED' || upper === 'CANCELED') return 'Đã hủy';
        return status;
    }

    // Chuẩn hóa phương thức thanh toán
    function normalizePaymentMethod(method) {
        if (!method) return 'Thanh toán khi nhận hàng (COD)';
        const m = String(method).trim().toUpperCase();
        if (m === 'COD' || m.includes('NHẬN HÀNG') || m.includes('TIỀN MẶT')) {
            return 'Thanh toán khi nhận hàng (COD)';
        }
        if (m === 'VIETQR' || m.includes('QR') || m.includes('CHUYỂN KHOẢN')) {
            return 'Chuyển khoản VietQR';
        }
        return method;
    }

    // Chuẩn hóa trạng thái thanh toán (Mặc định "Chưa xác định" nếu thiếu dữ liệu cũ - FE-05A.2 & FE-05A.4)
    function normalizePaymentStatus(status, method, orderStatus) {
        if (status) {
            const s = String(status).trim();
            if (PAYMENT_STATUS_MAP[s]) return s;
            if (s === 'PENDING' || s === 'WAITING') return 'Chờ xác nhận thanh toán';
            if (s === 'PAID') return 'Đã thanh toán';
            if (s === 'UNPAID') return 'Chưa thanh toán';
            if (s === 'FAILED') return 'Thanh toán thất bại';
            if (s === 'REFUND_PENDING' || s === 'PENDING_REFUND') return 'Chờ hoàn tiền';
            if (s === 'PARTIAL_REFUND') return 'Hoàn tiền một phần';
            if (s === 'REFUNDED') return 'Đã hoàn tiền';
        }
        if (orderStatus === 'Đã hủy') return 'Chưa thanh toán';
        if (method) {
            const m = String(method).toUpperCase();
            if (m.includes('VIETQR') || m.includes('QR') || m.includes('CHUYỂN KHOẢN')) return 'Chờ xác nhận thanh toán';
            if (m.includes('COD') || m.includes('NHẬN HÀNG')) return 'Chưa thanh toán';
        }
        return 'Chưa xác định';
    }

    // Chuyển đổi ngày giờ chuẩn múi giờ Asia/Ho_Chi_Minh cho số serial của Microsoft Excel (FE-05A.4)
    function convertDateToVNExcelDate(dateInput) {
        if (!dateInput) return null;
        const d = (dateInput instanceof Date) ? dateInput : new Date(dateInput);
        if (isNaN(d.getTime())) return null;

        try {
            const formatter = new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
                hour12: false
            });
            const parts = Object.fromEntries(formatter.formatToParts(d).map(p => [p.type, p.value]));
            const hour = parts.hour === '24' ? 0 : parseInt(parts.hour, 10);
            return new Date(Date.UTC(
                parseInt(parts.year, 10),
                parseInt(parts.month, 10) - 1,
                parseInt(parts.day, 10),
                hour,
                parseInt(parts.minute, 10),
                parseInt(parts.second, 10)
            ));
        } catch (e) {
            return new Date(d.getTime() + (7 * 60 + d.getTimezoneOffset()) * 60 * 1000);
        }
    }

    // Việt hóa tên vai trò quản trị (FE-05A)
    const V2_ROLES_CATALOG = [
        { code: 'SUPER_ADMIN', name: 'Quản trị viên cấp cao', scope: 'ALL', description: 'Toàn quyền cấu hình hệ thống, chi nhánh, giá bán và bảo mật' },
        { code: 'OPS_MANAGER', name: 'Quản lý vận hành', scope: 'ALL', description: 'Quản lý hoạt động kinh doanh, kho vận, P&L đa chi nhánh' },
        { code: 'STORE_MANAGER', name: 'Quản lý chi nhánh', scope: 'BRANCH', description: 'Quản lý ca làm việc, nhân viên, tồn kho và thu chi tại chi nhánh' },
        { code: 'SHIFT_LEADER', name: 'Trưởng ca', scope: 'BRANCH', description: 'Điều hành ca bán hàng, kiểm soát pha chế và bàn giao tiền mặt' },
        { code: 'BARISTA', name: 'Nhân viên pha chế', scope: 'BRANCH', description: 'Thực hiện định lượng công thức, pha chế đồ uống theo đơn' },
        { code: 'CASHIER', name: 'Thu ngân', scope: 'BRANCH', description: 'Tiếp nhận đơn hàng POS, thanh toán và in hóa đơn cho khách' },
        { code: 'INVENTORY_STAFF', name: 'Quản lý kho', scope: 'BRANCH', description: 'Nhập hàng, kiểm đếm tồn kho, xuất hủy nguyên vật liệu' },
        { code: 'ACCOUNTANT', name: 'Kế toán', scope: 'ALL', description: 'Theo dõi doanh thu, giá vốn, chi phí vận hành, P&L và xuất báo cáo tài chính' }
    ];

    const PROTECTED_NO_DELETE_MODULES = ['ORDERS', 'FINANCE_BI', 'SYSTEM', 'CUSTOMERS', 'INVENTORY'];

    const RBAC_MODULES = [
        { key: 'DASHBOARD', label: 'Tổng quan & Điều hành (FE-05G)' },
        { key: 'ORDERS', label: 'Đơn hàng & POS (FE-05A)' },
        { key: 'CATALOG', label: 'Sản phẩm, Danh mục, Topping & Combo (FE-05B/C)' },
        { key: 'PRICING', label: 'Bảng giá đa thị trường (FE-05L)' },
        { key: 'CUSTOMERS', label: 'Khách hàng & Điểm thưởng (FE-05D)' },
        { key: 'PROMOTIONS', label: 'Khuyến mãi & Flash Sale (FE-05E)' },
        { key: 'INVENTORY', label: 'Quản lý kho & BOM (FE-05F)' },
        { key: 'SUPPLIERS', label: 'Nhà cung cấp & PO (FE-05M)' },
        { key: 'BRANCHES', label: 'Chi nhánh & Thị trường (FE-05I)' },
        { key: 'EMPLOYEES', label: 'Nhân viên & Phân ca (FE-05J)' },
        { key: 'FINANCE_BI', label: 'Báo cáo, DSS & Chi phí OPEX (FE-05G/K/N)' },
        { key: 'SYSTEM', label: 'Tài khoản, RBAC, Audit & Cài đặt (FE-05H)' }
    ];

    const DEFAULT_ROLE_PERMISSIONS = {
        SUPER_ADMIN: Object.fromEntries(RBAC_MODULES.map(m => [
            m.key,
            { view: true, create: true, edit: true, delete: !PROTECTED_NO_DELETE_MODULES.includes(m.key), export: true }
        ])),
        OPS_MANAGER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: true },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: true },
            CATALOG: { view: true, create: true, edit: true, delete: false, export: true },
            PRICING: { view: true, create: true, edit: true, delete: false, export: true },
            CUSTOMERS: { view: true, create: false, edit: true, delete: false, export: true },
            PROMOTIONS: { view: true, create: true, edit: true, delete: false, export: true },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: true, delete: false, export: true },
            BRANCHES: { view: true, create: false, edit: true, delete: false, export: true },
            EMPLOYEES: { view: true, create: true, edit: true, delete: false, export: true },
            FINANCE_BI: { view: true, create: true, edit: true, delete: false, export: true },
            SYSTEM: { view: true, create: false, edit: false, delete: false, export: true }
        },
        STORE_MANAGER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: true },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: true },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: false, delete: false, export: false },
            BRANCHES: { view: true, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: true, create: false, edit: true, delete: false, export: true },
            FINANCE_BI: { view: true, create: true, edit: false, delete: false, export: true },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        SHIFT_LEADER: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: true, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: true, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        BARISTA: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: false, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: false, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: false, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: false, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: false, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        CASHIER: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: true, create: true, edit: true, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: true, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: true, create: true, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: false, create: false, edit: false, delete: false, export: false },
            SUPPLIERS: { view: false, create: false, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        INVENTORY_STAFF: {
            DASHBOARD: { view: false, create: false, edit: false, delete: false, export: false },
            ORDERS: { view: false, create: false, edit: false, delete: false, export: false },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: false },
            PRICING: { view: false, create: false, edit: false, delete: false, export: false },
            CUSTOMERS: { view: false, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: false, create: false, edit: false, delete: false, export: false },
            INVENTORY: { view: true, create: true, edit: true, delete: false, export: true },
            SUPPLIERS: { view: true, create: true, edit: false, delete: false, export: false },
            BRANCHES: { view: false, create: false, edit: false, delete: false, export: false },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: false, create: false, edit: false, delete: false, export: false },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        },
        ACCOUNTANT: {
            DASHBOARD: { view: true, create: false, edit: false, delete: false, export: true },
            ORDERS: { view: true, create: false, edit: false, delete: false, export: true },
            CATALOG: { view: true, create: false, edit: false, delete: false, export: true },
            PRICING: { view: true, create: false, edit: false, delete: false, export: true },
            CUSTOMERS: { view: false, create: false, edit: false, delete: false, export: false },
            PROMOTIONS: { view: true, create: false, edit: false, delete: false, export: true },
            INVENTORY: { view: true, create: false, edit: false, delete: false, export: true },
            SUPPLIERS: { view: true, create: false, edit: false, delete: false, export: true },
            BRANCHES: { view: true, create: false, edit: false, delete: false, export: true },
            EMPLOYEES: { view: false, create: false, edit: false, delete: false, export: false },
            FINANCE_BI: { view: true, create: true, edit: true, delete: false, export: true },
            SYSTEM: { view: false, create: false, edit: false, delete: false, export: false }
        }
    };

    function formatRoleName(role) {
        if (!role) return 'Quản trị viên cấp cao';
        const r = String(role).toUpperCase();
        const found = V2_ROLES_CATALOG.find(x => x.code === r);
        if (found) return found.name;
        if (r.includes('SUPER_ADMIN') || r.includes('SUPER ADMIN') || r === 'ADMIN' || r === 'ADMINISTRATOR') return 'Quản trị viên cấp cao';
        if (r.includes('OPS')) return 'Quản lý vận hành';
        if (r.includes('STORE')) return 'Quản lý chi nhánh';
        if (r.includes('SHIFT')) return 'Trưởng ca';
        if (r.includes('BARISTA')) return 'Nhân viên pha chế';
        if (r.includes('CASHIER')) return 'Thu ngân';
        if (r.includes('ACCOUNTANT') || r.includes('KẾ TOÁN')) return 'Kế toán';
        if (r.includes('WAREHOUSE') || r.includes('INVENTORY')) return 'Quản lý kho';
        if (r.includes('CUSTOMER') || r.includes('KHÁCH')) return 'Khách hàng';
        if (r.includes('STAFF') || r.includes('NHÂN VIÊN')) return 'Nhân viên';
        return role;
    }

    // Tạo dữ liệu mẫu ban đầu
    
    // ========================================================
    // FE-05I: DỮ LIỆU GỐC 6 CHI NHÁNH CHUỖI RÊVE CAFÉ & TEA (V2)
    // Căn cứ: REVE_DATA_02_3_BRANCH_ADDRESS_MASTER.md & REVE_DATA_01_BRANCH_AND_STAFF_PLAN.md
    // ========================================================
    const DEFAULT_BRANCHES = [
        {
                "id": 1,
                "code": "HCM-01",
                "refCode": "REV-HCM-01",
                "name": "Rêve Võ Văn Ngân",
                "marketId": "HCM",
                "marketName": "TP. Hồ Chí Minh",
                "zone": "Thủ Đức",
                "address": "128 Võ Văn Ngân, phường Thủ Đức, TP.HCM",
                "historicalAddress": "128 Võ Văn Ngân, Phường Linh Chiểu, TP. Thủ Đức, TP.HCM",
                "wardCode": "THU_DUC",
                "provinceCode": "79",
                "phone": "028.3822.1101",
                "email": "hcm01@reve.vn",
                "openedAt": "2024-12-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 280,
                "capacity": 120,
                "staffCount": 12,
                "managerId": "NV-005",
                "managerName": "Vũ Minh Khôi",
                "monthlyRent": 180000000,
                "coordinates": {
                        "lat": 10.85074,
                        "lng": 106.77189
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6444,
                                "net_revenue": 570519337,
                                "cogs": 178288517,
                                "gross_profit": 392230821,
                                "opex": 369352577,
                                "profit_after_opex": 22878244,
                                "aov": 88535
                        },
                        "last_month": {
                                "completed_orders": 6598,
                                "net_revenue": 591484133,
                                "cogs": 183769552,
                                "gross_profit": 407714581,
                                "opex": 372942247,
                                "profit_after_opex": 34772334,
                                "aov": 89646
                        },
                        "this_quarter": {
                                "completed_orders": 13042,
                                "net_revenue": 1162003470,
                                "cogs": 362058068,
                                "gross_profit": 799945402,
                                "opex": 742294824,
                                "profit_after_opex": 57650578,
                                "aov": 89097
                        },
                        "this_year": {
                                "completed_orders": 71874,
                                "net_revenue": 6344364392,
                                "cogs": 1974471382,
                                "gross_profit": 4369893010,
                                "opex": 4075639747,
                                "profit_after_opex": 294253263,
                                "aov": 88271
                        },
                        "all_time": {
                                "completed_orders": 165703,
                                "net_revenue": 14599906582,
                                "cogs": 4530285700,
                                "gross_profit": 10069620882,
                                "opex": 8895811508,
                                "profit_after_opex": 1173809374,
                                "aov": 88109
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-005",
                                "name": "Vũ Minh Khôi",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-006",
                                "name": "Đặng Hoàng Minh",
                                "role": "Phó Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-007",
                                "name": "Bùi Thảo Linh",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-008",
                                "name": "Nguyễn Văn Hùng",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-009",
                                "name": "Trần Quốc Bảo",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-010",
                                "name": "Lê Minh Khang",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-011",
                                "name": "Võ Thị Bích Ngọc",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-012",
                                "name": "Đỗ Phương Uyên",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-013",
                                "name": "Huỳnh Thanh Sang",
                                "role": "Nhân viên phục vụ",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-014",
                                "name": "Ngô Gia Huy",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-015",
                                "name": "Lý Hoàng Phi",
                                "role": "Nhân viên Quản lý kho",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-016",
                                "name": "Phan Thanh Tùng",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Chi nhánh Flagship khu Đông TP.HCM, đối tượng sinh viên & giảng viên"
        },
        {
                "id": 2,
                "code": "HCM-02",
                "refCode": "REV-HCM-02",
                "name": "Rêve Lê Thánh Tôn",
                "marketId": "HCM",
                "marketName": "TP. Hồ Chí Minh",
                "zone": "Trung tâm TP.HCM",
                "address": "45 Lê Thánh Tôn, phường Sài Gòn, TP.HCM",
                "historicalAddress": "45 Lê Thánh Tôn, Phường Bến Nghé, Quận 1, TP.HCM",
                "wardCode": "SAI_GON",
                "provinceCode": "79",
                "phone": "028.3822.1102",
                "email": "hcm02@reve.vn",
                "openedAt": "2025-02-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 220,
                "capacity": 85,
                "staffCount": 10,
                "managerId": "NV-017",
                "managerName": "Trịnh Đình Quang",
                "monthlyRent": 95000000,
                "coordinates": {
                        "lat": 10.77818,
                        "lng": 106.70205
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6449,
                                "net_revenue": 564620890,
                                "cogs": 174455648,
                                "gross_profit": 390165242,
                                "opex": 254411847,
                                "profit_after_opex": 135753395,
                                "aov": 87552
                        },
                        "last_month": {
                                "completed_orders": 6626,
                                "net_revenue": 581049033,
                                "cogs": 180107578,
                                "gross_profit": 400941455,
                                "opex": 257680707,
                                "profit_after_opex": 143260748,
                                "aov": 87692
                        },
                        "this_quarter": {
                                "completed_orders": 13075,
                                "net_revenue": 1145669923,
                                "cogs": 354563226,
                                "gross_profit": 791106697,
                                "opex": 512092554,
                                "profit_after_opex": 279014143,
                                "aov": 87623
                        },
                        "this_year": {
                                "completed_orders": 71764,
                                "net_revenue": 6345818049,
                                "cogs": 1979123505,
                                "gross_profit": 4366694544,
                                "opex": 2811186587,
                                "profit_after_opex": 1555507957,
                                "aov": 88426
                        },
                        "all_time": {
                                "completed_orders": 150831,
                                "net_revenue": 13318155003,
                                "cogs": 4150027197,
                                "gross_profit": 9168127807,
                                "opex": 5622176884,
                                "profit_after_opex": 3545950923,
                                "aov": 88299
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-017",
                                "name": "Trịnh Đình Quang",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-018",
                                "name": "Cao Thục Đoan",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-019",
                                "name": "Vũ Hải Đăng",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-020",
                                "name": "Bùi Mai Anh",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-021",
                                "name": "Đặng Quốc Cường",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-022",
                                "name": "Lâm Khải Vĩ",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-023",
                                "name": "Hoàng Ngọc Mai",
                                "role": "Nhân viên phục vụ",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-024",
                                "name": "Phạm Quốc Huy",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-025",
                                "name": "Chu Đình Trọng",
                                "role": "Nhân viên Quản lý kho",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-026",
                                "name": "Tạ Quốc Hưng",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Văn phòng tài chính, ngoại giao & Expats trung tâm TP.HCM"
        },
        {
                "id": 3,
                "code": "HCM-03",
                "refCode": "REV-HCM-03",
                "name": "Rêve Phan Văn Trị",
                "marketId": "HCM",
                "marketName": "TP. Hồ Chí Minh",
                "zone": "Khu dân cư TP.HCM",
                "address": "366 Phan Văn Trị, phường An Nhơn, TP.HCM",
                "historicalAddress": "366 Phan Văn Trị, Phường 5, Quận Gò Vấp, TP.HCM",
                "wardCode": "AN_NHON",
                "provinceCode": "79",
                "phone": "028.3822.1103",
                "email": "hcm03@reve.vn",
                "openedAt": "2025-05-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 240,
                "capacity": 95,
                "staffCount": 8,
                "managerId": "NV-027",
                "managerName": "Trần Thảo Vy",
                "monthlyRent": 110000000,
                "coordinates": {
                        "lat": 10.82558,
                        "lng": 106.68832
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6366,
                                "net_revenue": 558688613,
                                "cogs": 172793933,
                                "gross_profit": 385894680,
                                "opex": 255734267,
                                "profit_after_opex": 130160413,
                                "aov": 87761
                        },
                        "last_month": {
                                "completed_orders": 6616,
                                "net_revenue": 578344282,
                                "cogs": 180808686,
                                "gross_profit": 397535597,
                                "opex": 256870787,
                                "profit_after_opex": 140664810,
                                "aov": 87416
                        },
                        "this_quarter": {
                                "completed_orders": 12982,
                                "net_revenue": 1137032895,
                                "cogs": 353602618,
                                "gross_profit": 783430276,
                                "opex": 512605054,
                                "profit_after_opex": 270825222,
                                "aov": 87585
                        },
                        "this_year": {
                                "completed_orders": 71794,
                                "net_revenue": 6336500531,
                                "cogs": 1969042180,
                                "gross_profit": 4367458351,
                                "opex": 2816793687,
                                "profit_after_opex": 1550664664,
                                "aov": 88259
                        },
                        "all_time": {
                                "completed_orders": 131378,
                                "net_revenue": 11580723302,
                                "cogs": 3595358960,
                                "gross_profit": 7985364342,
                                "opex": 4870609733,
                                "profit_after_opex": 3114754609,
                                "aov": 88148
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-027",
                                "name": "Trần Thảo Vy",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-028",
                                "name": "Lương Kim Ngân",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-029",
                                "name": "Diệp Tuấn Kiệt",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-030",
                                "name": "Hà Thị Mỹ Duyên",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-031",
                                "name": "Khổng Minh Quân",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-032",
                                "name": "Bạch Yến Nhi",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-033",
                                "name": "Tống Gia Bảo",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-034",
                                "name": "Hồ Văn Quyết",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Cư dân Cityland & Gia đình Gò Vấp, không gian rộng rãi"
        },
        {
                "id": 4,
                "code": "HN-01",
                "refCode": "REV-HN-01",
                "name": "Rêve Xuân Thủy",
                "marketId": "HN",
                "marketName": "Hà Nội",
                "zone": "Cầu Giấy",
                "address": "144 Xuân Thủy, phường Cầu Giấy, Hà Nội",
                "historicalAddress": "144 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội",
                "wardCode": "CAU_GIAY",
                "provinceCode": "01",
                "phone": "024.3822.1101",
                "email": "hn01@reve.vn",
                "openedAt": "2025-07-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 260,
                "capacity": 110,
                "staffCount": 10,
                "managerId": "NV-035",
                "managerName": "Phạm Quang Vinh",
                "monthlyRent": 195000000,
                "coordinates": {
                        "lat": 21.03684,
                        "lng": 105.78247
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6481,
                                "net_revenue": 607015237,
                                "cogs": 178956991,
                                "gross_profit": 428058246,
                                "opex": 370416807,
                                "profit_after_opex": 57641439,
                                "aov": 93661
                        },
                        "last_month": {
                                "completed_orders": 6692,
                                "net_revenue": 622305676,
                                "cogs": 182031387,
                                "gross_profit": 440274289,
                                "opex": 374191037,
                                "profit_after_opex": 66083252,
                                "aov": 92992
                        },
                        "this_quarter": {
                                "completed_orders": 13173,
                                "net_revenue": 1229320913,
                                "cogs": 360988378,
                                "gross_profit": 868332535,
                                "opex": 744607844,
                                "profit_after_opex": 123724691,
                                "aov": 93321
                        },
                        "this_year": {
                                "completed_orders": 72138,
                                "net_revenue": 6689661812,
                                "cogs": 1970525451,
                                "gross_profit": 4719136362,
                                "opex": 4087605227,
                                "profit_after_opex": 631531135,
                                "aov": 92734
                        },
                        "all_time": {
                                "completed_orders": 116357,
                                "net_revenue": 10781980587,
                                "cogs": 3178388328,
                                "gross_profit": 7603592259,
                                "opex": 6322499849,
                                "profit_after_opex": 1281092410,
                                "aov": 92663
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-035",
                                "name": "Phạm Quang Vinh",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-036",
                                "name": "Nguyễn Thu Trang",
                                "role": "Phó Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-037",
                                "name": "Lê Đức Anh",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-038",
                                "name": "Vũ Thị Hải Yến",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-039",
                                "name": "Hoàng Đình Trọng",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-040",
                                "name": "Đỗ Ngọc Lan",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-041",
                                "name": "Bùi Mạnh Cường",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-042",
                                "name": "Đào Hồng Nhung",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-043",
                                "name": "Trần Văn Đức",
                                "role": "Nhân viên Quản lý kho",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-044",
                                "name": "Nguyễn Văn Nam",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Sinh viên cụm ĐHQG & Khối CNTT Duy Tân - Cầu Giấy"
        },
        {
                "id": 5,
                "code": "DN-01",
                "refCode": "REV-DN-01",
                "name": "Rêve Bạch Đằng",
                "marketId": "DN",
                "marketName": "Đà Nẵng",
                "zone": "Hải Châu",
                "address": "68 Bạch Đằng, phường Hải Châu, Đà Nẵng",
                "historicalAddress": "68 Bạch Đằng, Phường Hải Châu 1, Quận Hải Châu, Đà Nẵng",
                "wardCode": "HAI_CHAU",
                "provinceCode": "48",
                "phone": "0236.3821.101",
                "email": "dn01@reve.vn",
                "openedAt": "2025-09-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 310,
                "capacity": 130,
                "staffCount": 8,
                "managerId": "NV-045",
                "managerName": "Nguyễn Hữu Phước",
                "monthlyRent": 75000000,
                "coordinates": {
                        "lat": 16.06847,
                        "lng": 108.22409
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6400,
                                "net_revenue": 522253539,
                                "cogs": 172300056,
                                "gross_profit": 349953483,
                                "opex": 223463657,
                                "profit_after_opex": 126489826,
                                "aov": 81602
                        },
                        "last_month": {
                                "completed_orders": 6663,
                                "net_revenue": 546952557,
                                "cogs": 182485105,
                                "gross_profit": 364467451,
                                "opex": 224522577,
                                "profit_after_opex": 139944874,
                                "aov": 82088
                        },
                        "this_quarter": {
                                "completed_orders": 13063,
                                "net_revenue": 1069206095,
                                "cogs": 354785161,
                                "gross_profit": 714420934,
                                "opex": 447986234,
                                "profit_after_opex": 266434700,
                                "aov": 81850
                        },
                        "this_year": {
                                "completed_orders": 72016,
                                "net_revenue": 5946913867,
                                "cogs": 1986084244,
                                "gross_profit": 3960829623,
                                "opex": 2462579727,
                                "profit_after_opex": 1498249896,
                                "aov": 82578
                        },
                        "all_time": {
                                "completed_orders": 100201,
                                "net_revenue": 8271964003,
                                "cogs": 2764800260,
                                "gross_profit": 5507163743,
                                "opex": 3359783675,
                                "profit_after_opex": 2147380068,
                                "aov": 82554
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-045",
                                "name": "Nguyễn Hữu Phước",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-046",
                                "name": "Lê Thị Thúy Hằng",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-047",
                                "name": "Trần Nhật Huy",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-048",
                                "name": "Đoàn Minh Tâm",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-049",
                                "name": "Phan Thị Như Quỳnh",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-050",
                                "name": "Huỳnh Văn Tài",
                                "role": "Thu ngân & Phục vụ",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-051",
                                "name": "Trần Đình Trọng",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-052",
                                "name": "Võ Đại Lực",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Khách du lịch ven sông Hàn, tầm nhìn cầu Rồng, view pháo hoa DIFF"
        },
        {
                "id": 6,
                "code": "HN-02",
                "refCode": "REV-HN-02",
                "name": "Rêve Tràng Tiền",
                "marketId": "HN",
                "marketName": "Hà Nội",
                "zone": "Trung tâm Hà Nội",
                "address": "12 Tràng Tiền, phường Hoàn Kiếm, Hà Nội",
                "historicalAddress": "12 Tràng Tiền, Phường Tràng Tiền, Quận Hoàn Kiếm, Hà Nội",
                "wardCode": "HOAN_KIEM",
                "provinceCode": "01",
                "phone": "024.3822.1102",
                "email": "hn02@reve.vn",
                "openedAt": "2025-11-01",
                "openTime": "07:00",
                "closeTime": "22:30",
                "area": 200,
                "capacity": 85,
                "staffCount": 8,
                "managerId": "NV-053",
                "managerName": "Dương Ngọc Linh",
                "monthlyRent": 85000000,
                "coordinates": {
                        "lat": 21.02534,
                        "lng": 105.85482
                },
                "salesChannels": [
                        "POS – Bán tại cửa hàng",
                        "Website – Bán trực tuyến"
                ],
                "fulfillmentMethods": [
                        "Dùng tại quán",
                        "Mang đi",
                        "Giao hàng"
                ],
                "deliveryZones": [
                        {
                                "zone": "Vùng 1 (0 - 3 km)",
                                "fee": 15000,
                                "freeThreshold": 150000,
                                "time": "15 - 25 phút"
                        },
                        {
                                "zone": "Vùng 2 (> 3 - 5 km)",
                                "fee": 25000,
                                "freeThreshold": 250000,
                                "time": "25 - 40 phút"
                        }
                ],
                "businessSim": {
                        "this_month": {
                                "completed_orders": 6381,
                                "net_revenue": 587172238,
                                "cogs": 172581717,
                                "gross_profit": 414590520,
                                "opex": 226525577,
                                "profit_after_opex": 188064944,
                                "aov": 92019
                        },
                        "last_month": {
                                "completed_orders": 6636,
                                "net_revenue": 606272808,
                                "cogs": 177172634,
                                "gross_profit": 429100174,
                                "opex": 229330887,
                                "profit_after_opex": 199769287,
                                "aov": 91361
                        },
                        "this_quarter": {
                                "completed_orders": 13017,
                                "net_revenue": 1193445046,
                                "cogs": 349754352,
                                "gross_profit": 843690694,
                                "opex": 455856464,
                                "profit_after_opex": 387834230,
                                "aov": 91684
                        },
                        "this_year": {
                                "completed_orders": 71830,
                                "net_revenue": 6641994858,
                                "cogs": 1962131207,
                                "gross_profit": 4679863651,
                                "opex": 2502557187,
                                "profit_after_opex": 2177306464,
                                "aov": 92468
                        },
                        "all_time": {
                                "completed_orders": 85547,
                                "net_revenue": 7921798934,
                                "cogs": 2340363256,
                                "gross_profit": 5581435678,
                                "opex": 2958111091,
                                "profit_after_opex": 2623324587,
                                "aov": 92602
                        }
                },
                "staffRoster": [
                        {
                                "code": "NV-053",
                                "name": "Dương Ngọc Linh",
                                "role": "Cửa hàng trưởng",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-054",
                                "name": "Chu Thị Bích Phương",
                                "role": "Barista Trưởng ca",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-055",
                                "name": "Trương Công Định",
                                "role": "Barista Chuyên nghiệp",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-056",
                                "name": "Lưu Phương Thảo",
                                "role": "Barista Bán thời gian",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-057",
                                "name": "Nguyễn Đức Trọng",
                                "role": "Thu ngân & Tiếp đón",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-058",
                                "name": "Đặng Thị Mai Hương",
                                "role": "Thu ngân & Phục vụ",
                                "type": "FULL_TIME"
                        },
                        {
                                "code": "NV-059",
                                "name": "Vũ Khánh Linh",
                                "role": "Nhân viên phục vụ",
                                "type": "PART_TIME"
                        },
                        {
                                "code": "NV-060",
                                "name": "Nguyễn Hoàng Nam",
                                "role": "Nhân viên Kho & Giao vận",
                                "type": "FULL_TIME"
                        }
                ],
                "status": "ACTIVE",
                "isProtected": true,
                "note": "Khách du lịch Phố Cổ & Nhà Hát Lớn, người sành điệu Tràng Tiền"
        }
];

    // Cấu trúc đơn vị hành chính 2026 (FE-05I.1)
    const ADMINISTRATIVE_DATA = {
        'HCM': {
            provinceCode: '79',
            provinceName: 'TP. Hồ Chí Minh',
            wards: [
                { code: 'THU_DUC', name: 'Phường Thủ Đức' },
                { code: 'SAI_GON', name: 'Phường Sài Gòn' },
                { code: 'AN_NHON', name: 'Phường An Nhơn' },
                { code: 'BEN_NGHE', name: 'Phường Bến Nghé' },
                { code: 'THAO_DIEN', name: 'Phường Thảo Điền' },
                { code: 'TAN_PHONG', name: 'Phường Tân Phong' }
            ]
        },
        'HN': {
            provinceCode: '01',
            provinceName: 'Thành phố Hà Nội',
            wards: [
                { code: 'CAU_GIAY', name: 'Phường Cầu Giấy' },
                { code: 'HOAN_KIEM', name: 'Phường Hoàn Kiếm' },
                { code: 'DICH_VONG', name: 'Phường Dịch Vọng Hậu' },
                { code: 'TRANG_TIEN', name: 'Phường Tràng Tiền' },
                { code: 'DONG_DA', name: 'Phường Đống Đa' }
            ]
        },
        'DN': {
            provinceCode: '48',
            provinceName: 'Thành phố Đà Nẵng',
            wards: [
                { code: 'HAI_CHAU', name: 'Phường Hải Châu' },
                { code: 'THANH_KHE', name: 'Phường Thanh Khê' },
                { code: 'SON_TRA', name: 'Phường Sơn Trà' },
                { code: 'HOA_KHANH', name: 'Phường Hòa Khánh' }
            ]
        }
    };

    // Danh sách nhân sự quản lý hợp lệ liên kết bằng ID (FE-05I.1)
    const ELIGIBLE_MANAGERS = [
        { id: 6, code: 'NV-005', name: 'Vũ Minh Khôi', title: 'Cửa hàng trưởng', branchCode: 'HCM-01' },
        { id: 18, code: 'NV-017', name: 'Trịnh Đình Quang', title: 'Cửa hàng trưởng', branchCode: 'HCM-02' },
        { id: 28, code: 'NV-027', name: 'Trần Thảo Vy', title: 'Cửa hàng trưởng', branchCode: 'HCM-03' },
        { id: 36, code: 'NV-035', name: 'Phạm Quang Vinh', title: 'Cửa hàng trưởng', branchCode: 'HN-01' },
        { id: 46, code: 'NV-045', name: 'Nguyễn Hữu Phước', title: 'Cửa hàng trưởng', branchCode: 'DN-01' },
        { id: 54, code: 'NV-053', name: 'Dương Ngọc Linh', title: 'Cửa hàng trưởng', branchCode: 'HN-02' }
    ];


    function seedInitialData() {
        // 1. Tài khoản nhân viên / quản trị viên (seed tối thiểu admin gốc; ensureV2AccountsSeeded sẽ đồng bộ đủ 13 tài khoản chuẩn)
        if (window.ReveSession?.mode === 'DEMO' && !localStorage.getItem(STORAGE_KEYS.ADMIN_USERS)) {
            const adminUsers = [
                {
                    id: 1,
                    username: 'admin',
                    password: 'reve123456',
                    fullName: 'Nguyễn Hoàng Long',
                    employeeCode: 'NV-001',
                    email: 'admin@reve.vn',
                    role: 'SUPER_ADMIN',
                    roleName: 'Quản trị viên cấp cao',
                    scopeBranch: 'ALL',
                    status: 'ACTIVE',
                    createdAt: '2024-12-01T08:00:00Z'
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

        // 3. Dữ liệu sản phẩm mẫu (đồng bộ từ PRODUCTS - Chuẩn hóa FE-05B)
        const ADMIN_CATALOG_VERSION_KEY = 'reve_admin_catalog_v3_fe05b';
        const storedAdminProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
        if (!storedAdminProducts || localStorage.getItem(ADMIN_CATALOG_VERSION_KEY) !== 'v3_fe05b') {
            localStorage.setItem(ADMIN_CATALOG_VERSION_KEY, 'v3_fe05b');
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
                const basePrice = Number(p.price) || 40000;
                // Giá vốn ước tính độc lập (~42% giá bán)
                const costPrice = Math.round(basePrice * 0.42);
                const grossProfit = basePrice - costPrice;
                const grossMargin = Math.round(((grossProfit / basePrice) * 100) * 10) / 10;

                let status = 'ACTIVE';
                let stockQuantity = 20 + (idx * 7) % 60;

                if (p.id === 45 || (p.name && p.name.includes('Nishio') && !p.name.includes('Latte'))) {
                    status = 'OUT_OF_STOCK';
                    stockQuantity = 0;
                } else if (p.id === 46 || (p.name && p.name.includes('Uji') && !p.name.includes('Latte'))) {
                    status = 'ACTIVE';
                    stockQuantity = 35;
                } else if (p.id === 47 || (p.name && p.name.includes('Yame') && !p.name.includes('Latte'))) {
                    status = 'ACTIVE';
                    stockQuantity = 42;
                } else if (idx === 3 || idx === 18) {
                    status = 'OUT_OF_STOCK';
                    stockQuantity = 0;
                }

                const sizes = (p.sizes && p.sizes.length > 0) ? p.sizes.map(s => {
                    const sPrice = Number(s.price) || basePrice;
                    const sCost = Math.round(sPrice * 0.42);
                    const sProfit = sPrice - sCost;
                    const sMargin = Math.round(((sProfit / sPrice) * 100) * 10) / 10;
                    return {
                        id: s.id,
                        name: `Size ${s.name || s.id}`,
                        price: sPrice,
                        costPrice: sCost,
                        grossProfit: sProfit,
                        grossMargin: sMargin,
                        priceAdj: sPrice - basePrice
                    };
                }) : (isDrink ? [
                    { id: 'S', name: 'Size Nhỏ (S)', priceAdj: -5000, price: basePrice - 5000, costPrice: Math.round((basePrice - 5000) * 0.42), grossProfit: (basePrice - 5000) - Math.round((basePrice - 5000) * 0.42), grossMargin: Math.round((((basePrice - 5000) - Math.round((basePrice - 5000) * 0.42)) / (basePrice - 5000)) * 1000) / 10 },
                    { id: 'M', name: 'Size Vừa (M - Chuẩn)', priceAdj: 0, price: basePrice, costPrice: costPrice, grossProfit: grossProfit, grossMargin: grossMargin },
                    { id: 'L', name: 'Size Lớn (L)', priceAdj: 10000, price: basePrice + 10000, costPrice: Math.round((basePrice + 10000) * 0.42), grossProfit: (basePrice + 10000) - Math.round((basePrice + 10000) * 0.42), grossMargin: Math.round((((basePrice + 10000) - Math.round((basePrice + 10000) * 0.42)) / (basePrice + 10000)) * 1000) / 10 }
                ] : []);

                return {
                    id: p.id || (idx + 1),
                    sku: sku,
                    name: p.name,
                    slug: p.slug || p.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                    category: p.category || 'ca-phe',
                    categoryName: p.categoryName || getCategoryName(p.category || 'ca-phe'),
                    description: p.description || `${p.name} chuẩn vị thơm ngon thượng hạng mang phong cách Rêve.`,
                    basePrice: basePrice,
                    costPrice: costPrice,
                    costEstimated: true,
                    grossProfit: grossProfit,
                    grossMargin: grossMargin,
                    isDrink: isDrink,
                    sizes: sizes,
                    allowedToppings: p.allowedToppings || (isDrink ? ['tran-chau-den', 'tran-chau-trang', 'pudding-trung', 'thach-dao', 'kem-cheese-macchiato'] : []),
                    images: [p.image || '/assets/Reve_logo.png'],
                    status: status,
                    stockQuantity: status === 'OUT_OF_STOCK' ? 0 : stockQuantity,
                    soldCount: 45 + (idx * 23) % 180,
                    createdAt: p.createdAt || '2026-01-10T08:00:00Z',
                    updatedAt: '2026-11-24T10:00:00Z'
                };
            });
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(adminProducts));
        }

        // 3.1. Dữ liệu danh mục mẫu (reve_admin_categories - FE-05B)
        const ADMIN_CATEGORIES_VERSION_KEY = 'reve_admin_categories_v1';
        if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES) || localStorage.getItem(ADMIN_CATEGORIES_VERSION_KEY) !== 'v1') {
            localStorage.setItem(ADMIN_CATEGORIES_VERSION_KEY, 'v1');
            const defaultCats = [
                { id: 1, slug: 'ca-phe', name: 'Cà phê', icon: 'fa-coffee', displayOrder: 1, status: 'ACTIVE', description: 'Cà phê Cầu Đất rang mộc thượng hạng và pha máy phong cách Ý' },
                { id: 2, slug: 'tra', name: 'Trà & Matcha', icon: 'fa-leaf', displayOrder: 2, status: 'ACTIVE', description: 'Trà trái cây tươi mát, trà sữa kem béo và Matcha Uji Nhật Bản' },
                { id: 3, slug: 'banh-ngot', name: 'Bánh ngọt', icon: 'fa-cake-candles', displayOrder: 3, status: 'ACTIVE', description: 'Bánh tươi nướng trong ngày phục vụ kèm đồ uống' },
                { id: 4, slug: 'phu-kien-reve', name: 'Phụ kiện Rêve', icon: 'fa-mug-hot', displayOrder: 4, status: 'ACTIVE', description: 'Bình giữ nhiệt cao cấp, ly sứ và phụ kiện thương hiệu Rêve' },
                { id: 5, slug: 'ca-phe-dong-goi', name: 'Cà phê đóng gói', icon: 'fa-box', displayOrder: 5, status: 'ACTIVE', description: 'Hạt cà phê nguyên chất, túi lọc phin giấy tiện lợi' },
                { id: 6, slug: 'bot-matcha', name: 'Bột Matcha', icon: 'fa-wand-magic-sparkles', displayOrder: 6, status: 'ACTIVE', description: 'Bột matcha thượng hạng nhập khẩu trực tiếp từ Kyoto' }
            ];
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCats));
        }

        // 3.2. Dữ liệu topping mẫu (reve_admin_toppings - FE-05B)
        const ADMIN_TOPPINGS_VERSION_KEY = 'reve_admin_toppings_v1';
        if (!localStorage.getItem(STORAGE_KEYS.TOPPINGS) || localStorage.getItem(ADMIN_TOPPINGS_VERSION_KEY) !== 'v1') {
            localStorage.setItem(ADMIN_TOPPINGS_VERSION_KEY, 'v1');
            const rawToppings = (typeof COMMON_TOPPINGS !== 'undefined' && Array.isArray(COMMON_TOPPINGS) && COMMON_TOPPINGS.length > 0) ? COMMON_TOPPINGS : [];

            const adminToppings = rawToppings.map((t, idx) => {
                const price = Number(t.price) || 8000;
                const costPrice = Math.round(price * 0.38); // ~38% cost
                const profit = price - costPrice;
                const margin = Math.round(((profit / price) * 100) * 10) / 10;
                return {
                    id: t.id,
                    name: t.name,
                    price: price,
                    costPrice: costPrice,
                    grossProfit: profit,
                    grossMargin: margin,
                    image: t.image || 'assets/images/products/topping/tran-chau-den.png',
                    status: (idx === 14) ? 'INACTIVE' : 'ACTIVE',
                    applicableCategories: ['ca-phe', 'tra'],
                    createdAt: '2026-01-10T08:00:00Z',
                    updatedAt: '2026-11-24T10:00:00Z'
                };
            });
            localStorage.setItem(STORAGE_KEYS.TOPPINGS, JSON.stringify(adminToppings));
        }

        // 4. Danh sách mã giảm giá & Khuyến mãi (FE-05E: Tải tự động từ promotions_master.json)
        const existingVouchers = localStorage.getItem(STORAGE_KEYS.VOUCHERS);
        if (existingVouchers) {
            try {
                const parsed = JSON.parse(existingVouchers);
                // Kiểm tra xem đã có voucher CHAOBANMOI từ Database V2 chưa
                if (!Array.isArray(parsed) || !parsed.some(v => v.code === 'CHAOBANMOI')) {
                    localStorage.removeItem(STORAGE_KEYS.VOUCHERS);
                }
            } catch (e) {
                localStorage.removeItem(STORAGE_KEYS.VOUCHERS);
            }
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

        // 6. Lịch sử xuất kho: khởi tạo tập 15 giao dịch chuẩn tại getStockMovements() khi chưa có dữ liệu

        // 7. Dữ liệu khách hàng mẫu (FE-05D: Sử dụng customers_master.json 600 hồ sơ thực tế, không có membershipTier)
        const existingCust = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
        if (existingCust) {
            try {
                const parsed = JSON.parse(existingCust);
                if (!Array.isArray(parsed) || parsed.length < 600 || parsed[0]?.membershipTier) {
                    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
                }
            } catch (e) {
                localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
            }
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
                    customerId: 1,
                    customerName: 'Nguyễn Văn Nam',
                    customerPhone: '0901234567',
                    customerEmail: 'nam.nguyen@gmail.com',
                    shippingAddress: 'Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
                    orderNote: 'Giao giờ trưa, gọi trước khi lên thang máy',
                    paymentMethod: 'Chuyển khoản VietQR',
                    paymentStatus: 'Chờ xác nhận thanh toán',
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
                    customerId: 2,
                    customerName: 'Trần Thị Mai',
                    customerPhone: '0912345678',
                    customerEmail: 'mai.tran@gmail.com',
                    shippingAddress: 'Số 45 Lê Duẩn, Bến Nghé, Quận 1, TP.HCM',
                    orderNote: 'Đóng gói cẩn thận giúp mình nhé',
                    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
                    paymentStatus: 'Chưa thanh toán',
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
                    customerId: 3,
                    customerName: 'Lê Hoàng Long',
                    customerPhone: '0987654321',
                    customerEmail: 'long.le@gmail.com',
                    shippingAddress: '15 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP.HCM',
                    orderNote: 'Giao lễ tân tòa nhà',
                    paymentMethod: 'Chuyển khoản VietQR',
                    paymentStatus: 'Đã thanh toán',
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
                    customerId: 4,
                    customerName: 'Phạm Minh Trang',
                    customerPhone: '0933456789',
                    customerEmail: 'trang.pham@yahoo.com',
                    shippingAddress: '88 Nguyễn Đình Chiểu, Đa Kao, Quận 1, TP.HCM',
                    orderNote: '',
                    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
                    paymentStatus: 'Chưa thanh toán',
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
                    status: 'Đang giao hàng',
                    createdAt: new Date(Date.now() - 3600000 * 36).toISOString()
                },
                {
                    orderCode: 'REV-20261106-4190',
                    customerId: 1,
                    customerName: 'Nguyễn Văn Nam',
                    customerPhone: '0901234567',
                    customerEmail: 'nam.nguyen@gmail.com',
                    shippingAddress: 'Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM',
                    orderNote: 'Uống rất ngon, lần sau tiếp tục ủng hộ',
                    paymentMethod: 'Chuyển khoản VietQR',
                    paymentStatus: 'Đã thanh toán',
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
                    customerId: 5,
                    customerName: 'Đặng Tuấn Kiệt',
                    customerPhone: '0977112233',
                    customerEmail: 'kiet.dang@outlook.com',
                    shippingAddress: '224 Pasteur, Phường 6, Quận 3, TP.HCM',
                    orderNote: 'Khách đổi ý đi công tác đột xuất',
                    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
                    paymentStatus: 'Chưa thanh toán',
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
                },
                {
                    orderCode: 'REV-20261109-5897',
                    customerId: 'USR-nttvan1806',
                    customerName: 'Nttvan1806',
                    customerPhone: '0901234567',
                    customerEmail: 'nttvan1806@gmail.com',
                    shippingAddress: '12 Lê Duẩn, Phường Bến Nghé, Quận 1, TP.HCM',
                    orderNote: 'Giao nhanh giúp mình',
                    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
                    paymentStatus: 'Chưa thanh toán',
                    voucherCode: 'FREESHIP',
                    items: [
                        {
                            product: { id: 16, name: 'Trà Sữa Rêve', price: 40000, isDrink: true },
                            name: 'Trà Sữa Rêve',
                            size: 'M',
                            quantity: 1,
                            unitPrice: 40000,
                            itemTotal: 40000
                        }
                    ],
                    subtotal: 42000,
                    shippingFee: 15000,
                    shippingDiscount: 15000,
                    discountAmount: 0,
                    totalPayment: 42000,
                    status: 'Chờ xác nhận',
                    createdAt: '2026-11-09T08:30:00.000Z'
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

        // 8. Danh sách Combo Rêve (FE-05C - Đồng bộ từ DEFAULT_COMBOS)
        if (!localStorage.getItem(STORAGE_KEYS.COMBOS)) {
            const defaultCombos = (typeof DEFAULT_COMBOS !== 'undefined' && Array.isArray(DEFAULT_COMBOS))
                ? DEFAULT_COMBOS
                : (typeof COMBOS_CONFIG !== 'undefined' && Array.isArray(COMBOS_CONFIG) ? COMBOS_CONFIG : []);
            localStorage.setItem(STORAGE_KEYS.COMBOS, JSON.stringify(defaultCombos));
        }

        // 9. Danh sách Chi nhánh Rêve (FE-05I)
        if (!localStorage.getItem(STORAGE_KEYS.BRANCHES)) {
            localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(DEFAULT_BRANCHES));
        } else {
            // Tự đồng bộ và bảo toàn 6 chi nhánh gốc
            try {
                const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.BRANCHES) || '[]');
                if (Array.isArray(stored)) {
                    let changed = false;
                    DEFAULT_BRANCHES.forEach(defB => {
                        const idx = stored.findIndex(b => b.code === defB.code || b.id === defB.id);
                        if (idx === -1) {
                            stored.push(defB);
                            changed = true;
                        } else {
                            if (!stored[idx].isProtected || stored[idx].zone !== defB.zone || stored[idx].name !== defB.name) {
                                stored[idx] = Object.assign({}, defB, stored[idx], {
                                    isProtected: true,
                                    zone: defB.zone,
                                    name: defB.name,
                                    address: defB.address,
                                    staffCount: defB.staffCount,
                                    businessSim: defB.businessSim,
                                    staffRoster: defB.staffRoster
                                });
                                changed = true;
                            }
                        }
                    });
                    if (changed) {
                        localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(stored));
                    }
                }
            } catch (e) {
                localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(DEFAULT_BRANCHES));
            }
        }

    }

    // Nạp dữ liệu vào localStorage ngay khi chạy
    seedInitialData();

    // Phục hồi dữ liệu kiểm thử bị thay đổi ngoài ý muốn (FE-05B.1)
    (function healTestData() {
        try {
            const storedProds = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            if (Array.isArray(storedProds) && storedProds.length > 0) {
                let healed = false;
                storedProds.forEach(p => {
                    const nameLower = (p.name || '').toLowerCase();
                    // Matcha Yame (id 47) -> Đang bán (ACTIVE), tồn kho 42 hộp
                    if (p.id === 47 || (nameLower.includes('yame') && !nameLower.includes('latte'))) {
                        if (p.status !== 'ACTIVE' || p.stockQuantity !== 42) {
                            p.status = 'ACTIVE';
                            p.stockQuantity = 42;
                            healed = true;
                        }
                    }
                    // Matcha Uji (id 46) -> Đang bán (ACTIVE), tồn kho 35 hộp
                    else if (p.id === 46 || (nameLower.includes('uji') && !nameLower.includes('latte') && !nameLower.includes('nishio') && !nameLower.includes('yame'))) {
                        if (p.status !== 'ACTIVE' || p.stockQuantity !== 35) {
                            p.status = 'ACTIVE';
                            p.stockQuantity = 35;
                            healed = true;
                        }
                    }
                    // Matcha Nishio (id 45) -> Tạm hết hàng (OUT_OF_STOCK), tồn kho 0 hộp
                    else if (p.id === 45 || (nameLower.includes('nishio') && !nameLower.includes('latte'))) {
                        if (p.status !== 'OUT_OF_STOCK' || p.stockQuantity !== 0) {
                            p.status = 'OUT_OF_STOCK';
                            p.stockQuantity = 0;
                            healed = true;
                        }
                    }
                });
                if (healed) {
                    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(storedProds));
                }
            }

            // Xóa các đơn test nếu có
            const storedOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            if (Array.isArray(storedOrders)) {
                const cleanedOrders = storedOrders.filter(o => !String(o.orderCode || '').startsWith('REV-TEST'));
                if (cleanedOrders.length !== storedOrders.length) {
                    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(cleanedOrders));
                }
            }
        } catch (e) {
            console.warn('Lỗi kiểm tra/phục hồi dữ liệu kiểm thử:', e);
        }
    })();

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
            if (typeof window !== 'undefined' && window.ReveAdminAccess) {
                window.ReveAdminAccess.clearSession(localStorage, sessionStorage);
            }
            localStorage.removeItem(STORAGE_KEYS.CURRENT_ADMIN);
            localStorage.removeItem('reve_admin_last_activity');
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
                if (window.ReveAdminDialog && typeof window.ReveAdminDialog.alert === 'function') {
                    window.ReveAdminDialog.alert('Bạn không có quyền truy cập vào chức năng này!', { title: 'Không có quyền truy cập' });
                }
                return null;
            }
            return current;
        },

        // 2. DỊCH VỤ DASHBOARD & CHỈ SỐ KPI (FE-05G — ĐỐI SOÁT DB V2)
        ensureBiReportsLoaded: async function () {
            if (_biMasterMemoryCache && _biMasterMemoryCache.period_branch_stats) {
                return _biMasterMemoryCache;
            }
            try {
                const res = await fetch('/admin/data/bi_reports_master.json?v=' + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.period_branch_stats) {
                        _biMasterMemoryCache = data;
                        return data;
                    }
                }
            } catch (e) {
                console.warn('[FE-05G] Không thể fetch bi_reports_master.json:', e);
            }
            return {
                anchor_date: '2026-11-30',
                markets: [],
                branches: [],
                customers_summary: { total_customers: 600, active_loyalty_members: 600 },
                period_branch_stats: {},
                channel_breakdown: {},
                monthly_series: [],
                daily_nov_series: [],
                category_stats: {},
                top_products_nov: [],
                top_combos_nov: [],
                hourly_workload_nov: [],
                weather_impact: [],
                calendar_events: [],
                voucher_performance: []
            };
        },

        _filterRowsByScope: function (rows, scope = {}) {
            if (!Array.isArray(rows)) return [];
            const branchCode = scope.branchCode || scope.branch || 'all';
            const marketId = scope.marketId || scope.market || 'all';
            if (branchCode && branchCode !== 'all' && branchCode !== 'ALL') {
                return rows.filter(r => r.branch_code === branchCode);
            }
            if (marketId && marketId !== 'all' && marketId !== 'ALL') {
                return rows.filter(r => (r.market_code || String(r.branch_code || '').split('-')[0]) === marketId);
            }
            return rows;
        },

        getDashboardStats: async function (dateRange = 'month', scope = {}) {
            this._assertServiceAccess('DASHBOARD', 'view');
            scope = this._enforceScope(scope);
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const customers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
            const invBranch = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const invBatches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');

            const isAllScope = (!scope.branchCode || scope.branchCode === 'all' || scope.branchCode === 'ALL')
                && (!scope.marketId || scope.marketId === 'all' || scope.marketId === 'ALL');
            const channelFilter = (scope.channel && scope.channel !== 'ALL' && scope.channel !== 'all') ? scope.channel : 'ALL';
            const fulfillmentFilter = (scope.fulfillment && scope.fulfillment !== 'ALL' && scope.fulfillment !== 'all') ? scope.fulfillment : 'ALL';

            const periodKey = dateRange === 'custom'
                ? 'custom'
                : (bi.period_branch_stats[dateRange] ? dateRange : 'month');

            let periodLabel = (bi.period_branch_stats[periodKey] || {}).label || 'Tháng 11/2026';
            let customNote = '';
            let scopedBranches = [];
            let hqOpex = 0;

            if (periodKey === 'custom' && scope.fromDate && scope.toDate) {
                const from = scope.fromDate;
                const to = scope.toDate;
                periodLabel = `Tùy chọn (${from.split('-').reverse().join('/')} - ${to.split('-').reverse().join('/')})`;
                const inNov = from >= '2026-11-01' && to <= '2026-11-30';
                const branchMap = {};
                if (inNov) {
                    this._filterRowsByScope(bi.daily_nov_series || [], scope)
                        .filter(d => d.date >= from && d.date <= to)
                        .forEach(d => {
                            if (!branchMap[d.branch_code]) {
                                branchMap[d.branch_code] = { branch_code: d.branch_code, market_code: d.market_code, total_orders: 0, completed_orders: 0, cancelled_orders: 0, refunded_orders: 0, refunded_amount: 0, gross_sales: 0, discount_amount: 0, shipping_fee: 0, net_revenue: 0, cogs: 0, gross_profit: 0, opex: 0, profit_after_opex: 0, active_customers: 0, items_sold: 0 };
                            }
                            const b = branchMap[d.branch_code];
                            b.completed_orders += (d.orders || 0);
                            b.total_orders += (d.orders || 0);
                            b.net_revenue += (d.net_revenue || 0);
                            b.gross_sales += (d.net_revenue || 0);
                            b.cogs += (d.cogs || 0);
                            b.gross_profit = b.net_revenue - b.cogs;
                            b.profit_after_opex = b.gross_profit;
                        });
                } else {
                    const fromM = from.slice(0, 7);
                    const toM = to.slice(0, 7);
                    customNote = 'Khoảng ngày ngoài T11/2026 được tổng hợp theo tháng dương lịch từ dữ liệu chuỗi 24 tháng.';
                    this._filterRowsByScope(bi.monthly_series || [], scope)
                        .filter(m => m.month >= fromM && m.month <= toM)
                        .forEach(m => {
                            if (!branchMap[m.branch_code]) {
                                branchMap[m.branch_code] = { branch_code: m.branch_code, market_code: m.market_code, total_orders: 0, completed_orders: 0, cancelled_orders: 0, refunded_orders: 0, refunded_amount: 0, gross_sales: 0, discount_amount: 0, shipping_fee: 0, net_revenue: 0, cogs: 0, gross_profit: 0, opex: 0, profit_after_opex: 0, active_customers: 0, items_sold: 0 };
                            }
                            const b = branchMap[m.branch_code];
                            b.completed_orders += (m.orders || 0);
                            b.total_orders += (m.orders || 0);
                            b.net_revenue += (m.net_revenue || 0);
                            b.gross_sales += (m.net_revenue || 0);
                            b.cogs += (m.cogs || 0);
                            b.gross_profit = b.net_revenue - b.cogs;
                            b.profit_after_opex = b.gross_profit;
                        });
                }
                scopedBranches = Object.values(branchMap);
            } else {
                const pObj = bi.period_branch_stats[periodKey] || { label: 'Tháng 11/2026', hq_opex: 0, by_branch: [] };
                periodLabel = pObj.label;
                scopedBranches = this._filterRowsByScope(pObj.by_branch || [], scope);
                hqOpex = isAllScope ? (pObj.hq_opex || 0) : 0;
            }

            // Nếu có lọc theo Kênh bán hoặc Phương thức nhận hàng
            const chPeriodKey = bi.channel_breakdown[periodKey] ? periodKey : 'month';
            const rawChScoped = this._filterRowsByScope(bi.channel_breakdown[chPeriodKey] || [], scope);
            const filteredChRows = rawChScoped.filter(r =>
                (channelFilter === 'ALL' || r.channel_code === channelFilter)
                && (fulfillmentFilter === 'ALL' || r.fulfillment_type === fulfillmentFilter)
            );

            let totalOrders, completedOrders, cancelledOrdersCount, refundedOrders, refundedAmount, itemsSold;
            let totalSubtotal, totalDiscount, totalShipping, totalRevenue, estimatedCOGS, grossProfit, branchOpexSum, totalOpex, profitAfterOpex;

            if (channelFilter !== 'ALL' || fulfillmentFilter !== 'ALL') {
                completedOrders = filteredChRows.reduce((s, r) => s + (r.orders || 0), 0);
                cancelledOrdersCount = filteredChRows.reduce((s, r) => s + (r.cancelled_orders || 0), 0);
                totalOrders = completedOrders + cancelledOrdersCount;
                refundedOrders = 0;
                refundedAmount = 0;
                itemsSold = completedOrders;
                totalSubtotal = filteredChRows.reduce((s, r) => s + (r.gross_sales || 0), 0);
                totalDiscount = filteredChRows.reduce((s, r) => s + (r.discount_amount || 0), 0);
                totalShipping = 0;
                totalRevenue = filteredChRows.reduce((s, r) => s + (r.net_revenue || 0), 0);
                estimatedCOGS = filteredChRows.reduce((s, r) => s + (r.cogs || 0), 0);
                grossProfit = totalRevenue - estimatedCOGS;
                // OPEX không phân bổ theo kênh bán hoặc phương thức nhận hàng
                branchOpexSum = 0;
                hqOpex = 0;
                totalOpex = 0;
                profitAfterOpex = null;
            } else {
                totalOrders = scopedBranches.reduce((s, r) => s + (r.total_orders || 0), 0);
                completedOrders = scopedBranches.reduce((s, r) => s + (r.completed_orders || 0), 0);
                cancelledOrdersCount = scopedBranches.reduce((s, r) => s + (r.cancelled_orders || 0), 0);
                refundedOrders = scopedBranches.reduce((s, r) => s + (r.refunded_orders || 0), 0);
                refundedAmount = scopedBranches.reduce((s, r) => s + (r.refunded_amount || 0), 0);
                itemsSold = scopedBranches.reduce((s, r) => s + (r.items_sold || 0), 0);
                totalSubtotal = scopedBranches.reduce((s, r) => s + (r.gross_sales || 0), 0);
                totalDiscount = scopedBranches.reduce((s, r) => s + (r.discount_amount || 0), 0);
                totalShipping = scopedBranches.reduce((s, r) => s + (r.shipping_fee || 0), 0);
                totalRevenue = scopedBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
                estimatedCOGS = scopedBranches.reduce((s, r) => s + (r.cogs || 0), 0);
                var directCOGS = scopedBranches.reduce((s, r) => s + (r.direct_cogs ?? r.cogs ?? 0), 0);
                var taxAmount = scopedBranches.reduce((s, r) => s + (r.tax_amount || 0), 0);
                grossProfit = totalRevenue - estimatedCOGS;
                branchOpexSum = scopedBranches.reduce((s, r) => s + (r.opex || 0), 0);
                totalOpex = branchOpexSum + hqOpex;
                profitAfterOpex = (periodKey === 'today' || periodKey === 'yesterday' || periodKey === '7days' || periodKey === 'custom')
                    ? null
                    : (grossProfit - totalOpex);
            }

            const profitMargin = totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0;
            const operatingMargin = (profitAfterOpex !== null && totalRevenue > 0) ? Number(((profitAfterOpex / totalRevenue) * 100).toFixed(1)) : null;
            const aov = completedOrders > 0 ? Math.round(totalRevenue / completedOrders) : 0;
            const cancelRatePct = totalOrders > 0 ? Number(((cancelledOrdersCount / totalOrders) * 100).toFixed(1)) : 0;

            // So sánh MoM (Tháng 11/2026 vs Tháng 10/2026)
            const lastMonthBranches = this._filterRowsByScope((bi.period_branch_stats.last_month || {}).by_branch || [], scope);
            const lastMonthRev = lastMonthBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
            const momGrowthPct = (periodKey === 'month' && channelFilter === 'ALL' && fulfillmentFilter === 'ALL' && lastMonthRev > 0)
                ? Number((((totalRevenue - lastMonthRev) / lastMonthRev) * 100).toFixed(2))
                : null;

            const todayBranches = this._filterRowsByScope((bi.period_branch_stats.today || {}).by_branch || [], scope);
            const todayRevenue = todayBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);
            const novBranches = this._filterRowsByScope((bi.period_branch_stats.month || {}).by_branch || [], scope);
            const monthRevenue = novBranches.reduce((s, r) => s + (r.net_revenue || 0), 0);

            const totalCustomers = Math.max(bi.customers_summary?.total_customers || 600, customers.length);
            const activeCustomers = scopedBranches.reduce((s, r) => s + (r.active_customers || 0), 0);

            // Cảnh báo vận hành thực tế + live localStorage
            const livePendingCount = orders.filter(o => {
                const st = normalizeOrderStatus(o.status);
                return st === 'Chờ xác nhận' || st === 'Đã xác nhận' || st === 'Đang chuẩn bị';
            }).length;
            const pendingOrders = (bi.alerts_snapshot?.pending_orders || 0) + livePendingCount;
            const lowStockCount = invBranch.filter(i => {
                const qty = Number(i.available_qty ?? i.on_hand_qty ?? i.stockQuantity ?? 0);
                const min = Number(i.min_stock_threshold ?? i.minThreshold ?? 10);
                return i.stock_status === 'LOW_STOCK' || i.stock_status === 'OUT_OF_STOCK' || qty <= min;
            }).length;
            const expiringBatchesCount = invBatches.filter(b => Number(b.days_until_expiry ?? 999) <= 15 && Number(b.quantity ?? 0) > 0).length;
            const endingPromosCount = bi.alerts_snapshot?.ending_promos || 0;

            const statusCounts = {
                pending: pendingOrders,
                completed: completedOrders,
                cancelled: cancelledOrdersCount
            };

            // Biểu đồ chuỗi thời gian: hỗ trợ granularity = 'day' | 'week' | 'month'
            const defaultGran = (periodKey === 'today' || periodKey === 'yesterday')
                ? 'hour'
                : ((periodKey === '7days' || periodKey === 'month' || periodKey === 'last_month') ? 'day' : 'month');
            const gran = scope.granularity || defaultGran;

            let tsLabels = [];
            let tsRevenues = [];
            let tsGrossProfits = [];
            let tsOperatingProfits = [];
            let tsOrders = [];

            if (gran === 'hour' || periodKey === 'today' || periodKey === 'yesterday') {
                const hourlyScoped = this._filterRowsByScope(bi.hourly_workload_nov || [], scope);
                const byHour = {};
                hourlyScoped.forEach(h => {
                    if (!byHour[h.hour]) byHour[h.hour] = { rev: 0, ord: 0 };
                    byHour[h.hour].rev += Number(h.avg_revenue || 0);
                    byHour[h.hour].ord += Number(h.avg_orders || 0);
                });
                Object.keys(byHour).map(Number).sort((a, b) => a - b).forEach(hr => {
                    const r = Math.round(byHour[hr].rev);
                    tsLabels.push(`${String(hr).padStart(2, '0')}:00`);
                    tsRevenues.push(r);
                    tsGrossProfits.push(Math.round(r * (profitMargin / 100)));
                    tsOperatingProfits.push(null);
                    tsOrders.push(Math.round(byHour[hr].ord));
                });
            } else if (gran === 'day') {
                const dailyScoped = this._filterRowsByScope(bi.daily_nov_series || [], scope);
                const byDay = {};
                dailyScoped.forEach(d => {
                    if (periodKey === 'custom' && scope.fromDate && scope.toDate && (d.date < scope.fromDate || d.date > scope.toDate)) return;
                    if (!byDay[d.date]) byDay[d.date] = { rev: 0, cogs: 0, ord: 0 };
                    byDay[d.date].rev += (d.net_revenue || 0);
                    byDay[d.date].cogs += (d.cogs || 0);
                    byDay[d.date].ord += (d.orders || 0);
                });
                let dayKeys = Object.keys(byDay).sort();
                if (periodKey === '7days') dayKeys = dayKeys.slice(-7);
                dayKeys.forEach(dk => {
                    const parts = dk.split('-');
                    tsLabels.push(`${parts[2]}/${parts[1]}`);
                    tsRevenues.push(byDay[dk].rev);
                    tsGrossProfits.push(byDay[dk].rev - byDay[dk].cogs);
                    tsOperatingProfits.push(null);
                    tsOrders.push(byDay[dk].ord);
                });
            } else if (gran === 'week') {
                const weeklyScoped = this._filterRowsByScope(bi.weekly_series || [], scope);
                const byWeek = {};
                weeklyScoped.forEach(w => {
                    if (!byWeek[w.week_start]) byWeek[w.week_start] = { rev: 0, cogs: 0, ord: 0 };
                    byWeek[w.week_start].rev += (w.net_revenue || 0);
                    byWeek[w.week_start].cogs += (w.cogs || 0);
                    byWeek[w.week_start].ord += (w.orders || 0);
                });
                Object.keys(byWeek).sort().forEach(wk => {
                    const p = wk.split('-');
                    tsLabels.push(`Tuần ${p[2]}/${p[1]}`);
                    tsRevenues.push(byWeek[wk].rev);
                    tsGrossProfits.push(byWeek[wk].rev - byWeek[wk].cogs);
                    tsOperatingProfits.push(null);
                    tsOrders.push(byWeek[wk].ord);
                });
            } else {
                const monthlyScoped = this._filterRowsByScope(bi.monthly_series || [], scope);
                const pnlMap = {};
                (bi.monthly_pnl_summary || []).forEach(p => { pnlMap[p.month] = p; });
                const byMonth = {};
                monthlyScoped.forEach(m => {
                    if (periodKey === 'year' && !m.month.startsWith('2026-')) return;
                    if (periodKey === 'quarter' && m.month !== '2026-10' && m.month !== '2026-11') return;
                    if (!byMonth[m.month]) byMonth[m.month] = { rev: 0, cogs: 0, ord: 0 };
                    byMonth[m.month].rev += (m.net_revenue || 0);
                    byMonth[m.month].cogs += (m.cogs || 0);
                    byMonth[m.month].ord += (m.orders || 0);
                });
                Object.keys(byMonth).sort().forEach(mk => {
                    const [yr, mo] = mk.split('-');
                    const pnl = pnlMap[mk];
                    tsLabels.push(`T${mo}/${yr.slice(2)}`);
                    tsRevenues.push(isAllScope && pnl ? pnl.net_revenue : byMonth[mk].rev);
                    tsGrossProfits.push(isAllScope && pnl ? pnl.gross_profit : (byMonth[mk].rev - byMonth[mk].cogs));
                    tsOperatingProfits.push(isAllScope && pnl ? pnl.profit_after_opex : null);
                    tsOrders.push(byMonth[mk].ord);
                });
            }

            // Phân bổ Kênh bán (POS vs Website — không có OPEX theo kênh) & Phương thức nhận hàng
            const chMap = {
                IN_STORE: { channel_code: 'IN_STORE', channel_name: 'Tại cửa hàng', orders: 0, net_revenue: 0 },
                ONLINE_WEB: { channel_code: 'ONLINE_WEB', channel_name: 'Trực tuyến', orders: 0, net_revenue: 0 }
            };
            const ffMap = {
                DINE_IN: { label: 'POS — Dùng tại quán', rev: 0, orders: 0, color: '#8C292E' },
                TAKEAWAY: { label: 'POS — Mang đi', rev: 0, orders: 0, color: '#C27D00' },
                DELIVERY: { label: 'Website — Giao hàng', rev: 0, orders: 0, color: '#0288D1' },
                STORE_PICKUP: { label: 'Website — Nhận tại quán', rev: 0, orders: 0, color: '#2E7D32' }
            };
            rawChScoped.forEach(c => {
                if (chMap[c.channel_code]) {
                    chMap[c.channel_code].orders += (c.orders || 0);
                    chMap[c.channel_code].net_revenue += (c.net_revenue || 0);
                }
                const slot = ffMap[c.fulfillment_type];
                if (slot) {
                    slot.rev += (c.net_revenue || 0);
                    slot.orders += (c.orders || 0);
                }
            });
            const totalChRev = Object.values(chMap).reduce((s, c) => s + c.net_revenue, 0);
            const channelSummary = Object.values(chMap).map(c => ({
                ...c,
                aov: c.orders > 0 ? Math.round(c.net_revenue / c.orders) : 0,
                share_pct: totalChRev > 0 ? Number(((c.net_revenue / totalChRev) * 100).toFixed(1)) : 0
            }));
            const ffItems = Object.values(ffMap);

            // Sản phẩm nổi bật tách riêng: Bán chạy, Lợi nhuận cao, Biên LN thấp (T11/2026)
            const allProds = bi.top_products_nov || [];
            const bestSellers = [...allProds].sort((a, b) => b.qty - a.qty).slice(0, 5);
            const topProfit = [...allProds].sort((a, b) => (b.gross_profit || 0) - (a.gross_profit || 0)).slice(0, 5);
            const lowMargin = [...allProds].filter(p => p.qty >= 200).sort((a, b) => a.margin_pct - b.margin_pct).slice(0, 5);
            const top10 = bestSellers;
            const catList = bi.category_stats[periodKey] || bi.category_stats.month || [];

            // Ma trận chi nhánh kèm ngày khai trương & MoM
            const branchMetaMap = {};
            (bi.branches || []).forEach(b => { branchMetaMap[b.code] = b; });
            const lastMonthMap = {};
            lastMonthBranches.forEach(b => { lastMonthMap[b.branch_code] = b.net_revenue || 0; });

            const branchSummary = scopedBranches.map(b => {
                const meta = branchMetaMap[b.branch_code] || {};
                const gm = b.net_revenue > 0 ? Number(((b.gross_profit / b.net_revenue) * 100).toFixed(1)) : 0;
                const om = (b.opex > 0 && b.net_revenue > 0) ? Number((((b.profit_after_opex || 0) / b.net_revenue) * 100).toFixed(1)) : null;
                const bAov = b.completed_orders > 0 ? Math.round(b.net_revenue / b.completed_orders) : 0;
                const bTot = (b.total_orders || 0);
                const bCancel = bTot > 0 ? Number(((b.cancelled_orders / bTot) * 100).toFixed(1)) : 0;
                const prevRev = lastMonthMap[b.branch_code] || 0;
                const bMom = (periodKey === 'month' && prevRev > 0)
                    ? Number((((b.net_revenue - prevRev) / prevRev) * 100).toFixed(2))
                    : null;
                return {
                    ...b,
                    branch_name: meta.name || b.branch_code,
                    market_name: meta.market_name || b.market_code,
                    opened_at: meta.opened_at || null,
                    active_months: meta.active_months || 1,
                    gross_margin_pct: gm,
                    operating_margin_pct: om,
                    aov: bAov,
                    cancel_rate_pct: bCancel,
                    mom_growth_pct: bMom
                };
            }).sort((a, b) => b.net_revenue - a.net_revenue);

            return {
                periodKey,
                periodLabel,
                customNote,
                anchorDate: bi.anchor_date || '2026-11-30',
                granularity: gran,
                summary: {
                    totalRevenue,
                    todayRevenue,
                    monthRevenue,
                    totalSubtotal,
                    totalDiscount,
                    totalShipping,
                    refundedOrders,
                    refundedAmount,
                    itemsSold,
                    estimatedCOGS,
                    directCOGS: typeof directCOGS === 'number' ? directCOGS : estimatedCOGS,
                    taxAmount: typeof taxAmount === 'number' ? taxAmount : 0,
                    grossProfit,
                    profitMargin,
                    totalOpex,
                    hqOpex,
                    profitAfterOpex,
                    operatingMargin,
                    totalOrders,
                    activeOrders: completedOrders,
                    cancelledOrdersCount,
                    cancelRatePct,
                    totalCustomers,
                    activeCustomers,
                    aov,
                    momGrowthPct,
                    statusCounts
                },
                alerts: {
                    pendingOrders,
                    lowStockCount,
                    expiringBatchesCount,
                    endingPromosCount
                },
                channelSummary,
                featuredProducts: {
                    bestSellers,
                    topProfit,
                    lowMargin
                },
                charts: {
                    timeSeries: {
                        labels: tsLabels,
                        revenues: tsRevenues,
                        grossProfits: tsGrossProfits,
                        operatingProfits: tsOperatingProfits,
                        ordersCount: tsOrders
                    },
                    topProducts: {
                        labels: top10.map(p => p.name),
                        quantities: top10.map(p => p.qty),
                        revenues: top10.map(p => p.revenue)
                    },
                    categoryRevenue: {
                        labels: catList.map(c => c.category),
                        values: catList.map(c => c.revenue),
                        quantities: catList.map(c => c.qty),
                        cogs: catList.map(c => c.cogs)
                    },
                    statusDistribution: {
                        labels: ffItems.map(f => f.label),
                        counts: ffItems.map(f => f.orders),
                        revenues: ffItems.map(f => f.rev),
                        colors: ffItems.map(f => f.color)
                    }
                },
                branchSummary
            };
        },

        // 3. DỊCH VỤ QUẢN LÝ ĐƠN HÀNG
        getOrders: async function (filters = {}) {
            await simulateNetworkDelay(100);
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

            // Lọc theo tab trạng thái (chuẩn hóa 6 trạng thái)
            if (filters.status && filters.status !== 'all') {
                orders = orders.filter(o => normalizeOrderStatus(o.status) === filters.status);
            }

            // Lọc theo phương thức thanh toán
            if (filters.paymentMethod && filters.paymentMethod !== 'all') {
                const targetMethod = normalizePaymentMethod(filters.paymentMethod);
                orders = orders.filter(o => normalizePaymentMethod(o.paymentMethod) === targetMethod);
            }

            // Lọc theo trạng thái thanh toán (FE-05A.3 - Fix 3 tham số để đồng bộ VietQR)
            if (filters.paymentStatus && filters.paymentStatus !== 'all') {
                orders = orders.filter(o => normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status) === filters.paymentStatus);
            }

            // Helper xử lý mốc thời gian lọc ngày (FE-05A.3 - hỗ trợ dd/mm/yyyy và ISO theo múi giờ VN +07:00)
            function parseDateBoundary(dateStr, isEndOfDay = false) {
                if (!dateStr) return null;
                const s = String(dateStr).trim();
                const dmyMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
                if (dmyMatch) {
                    const day = dmyMatch[1].padStart(2, '0');
                    const month = dmyMatch[2].padStart(2, '0');
                    const year = dmyMatch[3];
                    const timePart = isEndOfDay ? '23:59:59.999' : '00:00:00.000';
                    return new Date(`${year}-${month}-${day}T${timePart}+07:00`).getTime();
                }
                const ymdMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                if (ymdMatch) {
                    const timePart = isEndOfDay ? '23:59:59.999' : '00:00:00.000';
                    return new Date(`${s}T${timePart}+07:00`).getTime();
                }
                const d = new Date(s);
                return isNaN(d.getTime()) ? null : d.getTime();
            }

            // Lọc theo khoảng thời gian (Từ ngày - Đến ngày)
            if (filters.fromDate) {
                const fromTime = parseDateBoundary(filters.fromDate, false);
                if (fromTime) orders = orders.filter(o => new Date(o.createdAt).getTime() >= fromTime);
            }
            if (filters.toDate) {
                const toTime = parseDateBoundary(filters.toDate, true);
                if (toTime) orders = orders.filter(o => new Date(o.createdAt).getTime() <= toTime);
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
            await simulateNetworkDelay(150);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const index = orders.findIndex(o => o.orderCode === orderCode);

            if (index === -1) {
                throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);
            }

            const current = ReveAdminAPI.getCurrentAdmin() || { fullName: 'Admin', role: 'SUPER_ADMIN' };
            const currentStatus = normalizeOrderStatus(orders[index].status);
            const targetStatus = normalizeOrderStatus(newStatus);

            // Kiểm soát trình tự nghiệp vụ nghiêm ngặt (FE-05A):
            // Chờ xác nhận → Đã xác nhận → Đang chuẩn bị → Đang giao hàng → Hoàn tất
            const allowedTransitions = {
                'Chờ xác nhận': ['Đã xác nhận'],
                'Đã xác nhận': ['Đang chuẩn bị'],
                'Đang chuẩn bị': ['Đang giao hàng'],
                'Đang giao hàng': ['Hoàn tất']
            };

            if (!allowedTransitions[currentStatus] || !allowedTransitions[currentStatus].includes(targetStatus)) {
                throw new Error(`Chuyển trạng thái không hợp lệ! Không thể chuyển từ "${currentStatus}" sang "${targetStatus}". Trình tự xử lý chuẩn: Chờ xác nhận ➔ Đã xác nhận ➔ Đang chuẩn bị ➔ Đang giao hàng ➔ Hoàn tất.`);
            }

            // Nghiệp vụ đơn hàng và thanh toán (FE-05A.4)
            const payMethodNorm = normalizePaymentMethod(orders[index].paymentMethod);
            const isVietQR = payMethodNorm.includes('VietQR') || String(orders[index].paymentMethod).toUpperCase().includes('QR');
            const currentPayStatus = normalizePaymentStatus(orders[index].paymentStatus, orders[index].paymentMethod, orders[index].status);

            // 1. VietQR: Cần xác nhận thanh toán trước khi đưa đơn trả trước vào chuẩn bị
            if (isVietQR && targetStatus === 'Đang chuẩn bị' && currentPayStatus !== 'Đã thanh toán') {
                throw new Error('Đơn hàng trả trước VietQR cần được xác nhận thanh toán ("Đã thanh toán") trước khi chuyển sang "Đang chuẩn bị". Vui lòng kiểm tra sao kê chuyển khoản và bấm Xác Nhận Tiền VietQR.');
            }

            // 2. VietQR: Không cho hoàn tất đơn trả trước khi chưa xác nhận thanh toán
            if (isVietQR && targetStatus === 'Hoàn tất' && currentPayStatus !== 'Đã thanh toán') {
                throw new Error('Không thể hoàn tất đơn hàng trả trước VietQR khi chưa xác nhận thanh toán.');
            }

            // 3. COD: Chỉ xác nhận hoàn tất khi đã giao hàng và xác nhận thu tiền theo quy trình
            if (!isVietQR && targetStatus === 'Hoàn tất') {
                orders[index].paymentStatus = 'Đã thanh toán';
                orders[index].paidAt = new Date().toISOString();
            }

            orders[index].status = targetStatus;
            orders[index].updatedAt = new Date().toISOString();

            // Ghi nhật ký xử lý đơn hàng (Audit Trail - FE-05A)
            const roleName = formatRoleName(current.role || current.roleName);
            const auditEntry = {
                orderCode: orderCode,
                fromStatus: currentStatus,
                toStatus: targetStatus,
                performedBy: current.fullName || 'Admin',
                role: roleName,
                timestamp: new Date().toISOString(),
                note: adminNote || `Chuyển trạng thái: ${currentStatus} ➔ ${targetStatus}`
            };

            if (!orders[index].timeline) {
                orders[index].timeline = [
                    { time: orders[index].createdAt, action: 'Đặt hàng thành công', user: orders[index].customerName || 'Khách hàng', note: 'Đơn hàng được khởi tạo trên website' }
                ];
            }
            orders[index].timeline.push({
                time: auditEntry.timestamp,
                action: `Chuyển trạng thái: ${currentStatus} ➔ ${targetStatus}`,
                user: auditEntry.performedBy,
                role: auditEntry.role,
                note: auditEntry.note
            });

            if (!orders[index].auditLogs) {
                orders[index].auditLogs = [];
            }
            orders[index].auditLogs.push(auditEntry);

            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
            return orders[index];
        },

        cancelOrder: async function (orderCode, cancelReason) {
            await simulateNetworkDelay(150);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const index = orders.findIndex(o => o.orderCode === orderCode);

            if (index === -1) {
                throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);
            }

            const currentStatus = normalizeOrderStatus(orders[index].status);

            // Kiểm tra trạng thái cho phép hủy (FE-05A)
            if (currentStatus === 'Hoàn tất') {
                throw new Error('Không thể hủy đơn hàng đã hoàn tất bằng thao tác hủy thông thường.');
            }
            if (currentStatus === 'Đang chuẩn bị' || currentStatus === 'Đang giao hàng') {
                throw new Error(`Đơn hàng đang ở trạng thái "${currentStatus}". Không thể tự ý hủy đơn trực tiếp; vui lòng liên hệ quầy bar/kho/vận chuyển (quy trình hủy sau khi pha chế & hoàn tiền cần bàn giao backend).`);
            }
            if (currentStatus === 'Đã hủy') {
                throw new Error('Đơn hàng này đã được hủy trước đó.');
            }

            if (!cancelReason || cancelReason.trim().length < 5) {
                throw new Error('Vui lòng nhập lý do hủy đơn hàng rõ ràng (tối thiểu 5 ký tự).');
            }

            const current = ReveAdminAPI.getCurrentAdmin() || { fullName: 'Admin', role: 'SUPER_ADMIN' };
            const roleName = formatRoleName(current.role || current.roleName);
            const trimmedReason = cancelReason.trim();

            // Kiểm tra trạng thái thanh toán khi hủy (FE-05A.4):
            // Nếu hủy đơn đã thanh toán, phân biệt trạng thái chờ hoàn tiền và đã hoàn tiền
            // Không mô phỏng việc hoàn tiền thật khi chưa có tích hợp thanh toán
            // Hủy đơn chưa thanh toán không phát sinh hoàn tiền
            const currentPayStatus = normalizePaymentStatus(orders[index].paymentStatus, orders[index].paymentMethod, orders[index].status);
            if (currentPayStatus === 'Đã thanh toán') {
                orders[index].paymentStatus = 'Chờ hoàn tiền';
            }

            orders[index].status = 'Đã hủy';
            orders[index].cancelReason = trimmedReason;
            orders[index].cancelledAt = new Date().toISOString();
            orders[index].updatedAt = new Date().toISOString();

            const auditEntry = {
                orderCode: orderCode,
                fromStatus: currentStatus,
                toStatus: 'Đã hủy',
                performedBy: current.fullName || 'Admin',
                role: roleName,
                timestamp: new Date().toISOString(),
                note: trimmedReason
            };

            if (!orders[index].timeline) {
                orders[index].timeline = [];
            }
            orders[index].timeline.push({
                time: auditEntry.timestamp,
                action: 'Hủy đơn hàng',
                user: auditEntry.performedBy,
                role: auditEntry.role,
                note: trimmedReason
            });

            if (!orders[index].auditLogs) {
                orders[index].auditLogs = [];
            }
            orders[index].auditLogs.push(auditEntry);

            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
            return orders[index];
        },

        // Đếm số đơn chờ xác nhận trên toàn hệ thống (FE-05A.2)
        getPendingOrdersCount: function () {
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            return orders.filter(o => normalizeOrderStatus(o.status) === 'Chờ xác nhận').length;
        },

        // Xác nhận đã nhận tiền thanh toán VietQR (FE-05A.4)
        confirmOrderPayment: async function (orderCode, note = '') {
            await simulateNetworkDelay(150);
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const index = orders.findIndex(o => o.orderCode === orderCode);
            if (index === -1) throw new Error(`Không tìm thấy đơn hàng mã ${orderCode}`);

            const current = this.getCurrentAdmin() || { fullName: 'Admin' };
            const roleName = formatRoleName(current.role || current.roleName);

            orders[index].paymentStatus = 'Đã thanh toán';
            orders[index].paidAt = new Date().toISOString();
            orders[index].updatedAt = new Date().toISOString();

            const auditEntry = {
                orderCode: orderCode,
                action: 'Xác nhận thanh toán',
                performedBy: current.fullName || 'Admin',
                role: roleName,
                timestamp: new Date().toISOString(),
                note: note || 'Xác nhận đã nhận đủ tiền chuyển khoản VietQR'
            };

            if (!orders[index].timeline) orders[index].timeline = [];
            orders[index].timeline.push(auditEntry);
            if (!orders[index].auditLogs) orders[index].auditLogs = [];
            orders[index].auditLogs.push(auditEntry);

            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

            this.logActivity({
                actionType: 'CONFIRM_PAYMENT',
                actionDesc: `Xác nhận thanh toán đơn ${orderCode}`,
                targetType: 'ORDER',
                targetId: orderCode,
                result: 'PAYMENT_CONFIRMED',
                metadata: { orderCode, paymentMethod: orders[index].paymentMethod }
            });

            return orders[index];
        },

        // Ghi nhật ký hoạt động truy vết (Audit Log - FE-05A.4 & FE-05H.1)
        logActivity: function (entry = {}) {
            try {
                const current = this.getCurrentAdmin() || {};
                const scopeSnap = typeof this.getUserScopeConstraint === 'function' ? this.getUserScopeConstraint() : null;
                const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
                const resolvedTargetId = entry.targetId !== undefined
                    ? entry.targetId
                    : (entry.entityId !== undefined ? entry.entityId : null);
                const resolvedTargetType = entry.targetType || entry.entityType || 'SYSTEM';
                const resolvedTargetName = entry.targetName || entry.entityName || entry.metadata?.targetName || entry.metadata?.name || (resolvedTargetId !== null && resolvedTargetId !== '' ? `#${resolvedTargetId}` : '');
                const resolvedDesc = entry.actionDesc || entry.detail || entry.description || '';
                const auditRecord = {
                    id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                    adminId: current.id || null,
                    username: current.username || 'unknown',
                    fullName: current.fullName || 'Quản trị viên',
                    role: current.role || 'STAFF',
                    roleName: formatRoleName(current.role || current.roleName),
                    scopeSnapshot: scopeSnap,
                    actionType: entry.actionType || entry.action || 'SYSTEM_ACTION',
                    actionDesc: resolvedDesc,
                    targetType: resolvedTargetType,
                    targetId: resolvedTargetId,
                    targetName: resolvedTargetName,
                    beforeValue: entry.beforeValue !== undefined ? entry.beforeValue : null,
                    afterValue: entry.afterValue !== undefined ? entry.afterValue : null,
                    reason: entry.reason || entry.errorMessage || null,
                    metadata: entry.metadata || {},
                    result: entry.result || 'SUCCESS',
                    timestamp: new Date().toISOString(),
                    timestampVN: new Intl.DateTimeFormat('vi-VN', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit',
                        hour12: false
                    }).format(new Date()).replace(',', '')
                };
                logs.unshift(auditRecord);
                if (logs.length > 500) logs.length = 500;
                localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
                return auditRecord;
            } catch (e) {
                console.warn('Lỗi ghi audit log:', e);
                return null;
            }
        },

        // Ghi nhận nhật ký cho thao tác chặn / hủy xóa (FE-05B.5 & FE-05C)
        recordDeleteAudit: function ({ entityType, target, result, reasons = [], actionDesc = '' }) {
            const typeLabel = entityType === 'CATEGORY' ? 'danh mục' : (entityType === 'TOPPING' ? 'topping' : (entityType === 'COMBO' ? 'combo' : 'sản phẩm'));
            const name = (target && (target.name || target.code)) || `#${target?.id || ''}`;
            const suffix = result === 'CANCELLED' ? '_CANCELLED' : (result === 'DENIED_PERMISSION' ? '_DENIED' : (result === 'BLOCKED' ? '_BLOCKED' : ''));
            const desc = actionDesc || (
                result === 'CANCELLED'
                    ? `Hủy xác nhận xóa ${typeLabel} "${name}"`
                    : (result === 'DENIED_PERMISSION'
                        ? `Từ chối quyền xóa ${typeLabel} "${name}"`
                        : `Chặn xóa ${typeLabel} "${name}": ${reasons.map(r => r.title).join('; ')}`)
            );
            return this.logActivity({
                actionType: `DELETE_${entityType}${suffix}`,
                actionDesc: desc,
                targetType: entityType,
                targetId: target ? target.id : null,
                targetName: name,
                result: result || 'BLOCKED',
                metadata: { reasons: reasons.map(r => ({ code: r.code, title: r.title, detail: r.detail })) }
            });
        },

        // Lấy danh sách nhật ký hoạt động truy vết
        getAuditLogs: async function (limit = 50) {
            await simulateNetworkDelay(100);
            const logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
            return logs.slice(0, limit);
        },

        // 4. DỊCH VỤ QUẢN LÝ SẢN PHẨM & THỰC ĐƠN (FE-05B)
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

            // Lọc theo trạng thái kinh doanh (ACTIVE, OUT_OF_STOCK, INACTIVE, DRAFT)
            if (filters.status && filters.status !== 'all') {
                products = products.filter(p => p.status === filters.status);
            }

            // Sắp xếp sản phẩm
            if (filters.sort) {
                switch (filters.sort) {
                    case 'price_asc':
                        products.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
                        break;
                    case 'price_desc':
                        products.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
                        break;
                    case 'name_asc':
                        products.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'vi'));
                        break;
                    case 'margin_desc':
                        products.sort((a, b) => (b.grossMargin || 0) - (a.grossMargin || 0));
                        break;
                    case 'stock_asc':
                        products.sort((a, b) => (a.stockQuantity || 0) - (b.stockQuantity || 0));
                        break;
                    case 'newest':
                    default:
                        products.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0) || (b.id - a.id));
                        break;
                }
            }

            return products;
        },

        getProductById: async function (id) {
            await simulateNetworkDelay(100);
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            const product = products.find(p => p.id === Number(id));
            if (!product) throw new Error('Không tìm thấy sản phẩm.');
            return product;
        },

        saveProduct: async function (productData) {
            await simulateNetworkDelay(250);
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');

            // Kiểm tra tính hợp lệ cơ bản
            if (!productData.name || !productData.name.trim()) {
                throw new Error('Tên sản phẩm không được để trống.');
            }
            if (!productData.category) {
                throw new Error('Vui lòng chọn danh mục cho sản phẩm.');
            }

            const basePrice = Number(productData.basePrice);
            if (isNaN(basePrice) || basePrice <= 0) {
                throw new Error('Giá bán gốc sản phẩm phải lớn hơn 0đ.');
            }

            const costPrice = Number(productData.costPrice);
            if (isNaN(costPrice) || costPrice <= 0) {
                throw new Error('Giá vốn gốc (COGS) phải lớn hơn 0đ.');
            }

            // Ràng buộc kinh doanh cốt lõi FE-05B: Giá bán > Giá vốn
            if (basePrice <= costPrice) {
                throw new Error('Giá bán phải lớn hơn giá vốn.');
            }

            const isDrink = productData.category === 'ca-phe' || productData.category === 'tra';
            const grossProfit = basePrice - costPrice;
            const grossMargin = Math.round(((grossProfit / basePrice) * 100) * 10) / 10;
            const costEstimated = Boolean(productData.costEstimated);

            // Xử lý SKU
            let sku = productData.sku ? productData.sku.trim().toUpperCase() : '';
            if (productData.id) {
                const targetId = Number(productData.id);
                const index = products.findIndex(p => p.id === targetId);
                if (index === -1) throw new Error('Không tìm thấy sản phẩm để cập nhật.');

                if (!sku) sku = products[index].sku || `REV-PRD-${String(targetId).padStart(3, '0')}`;

                // Kiểm tra trùng SKU với sản phẩm khác
                if (products.some(p => p.id !== targetId && p.sku === sku)) {
                    throw new Error(`Mã SKU "${sku}" đã được sử dụng bởi sản phẩm khác.`);
                }

                const oldProduct = products[index];
                const priceChanged = oldProduct.basePrice !== basePrice;

                // Xử lý các size
                const updatedSizes = isDrink ? (productData.sizes || oldProduct.sizes || []) : [];

                // Bảo toàn hình ảnh hiện có nếu người dùng không thay đổi (FE-05B.5)
                let resolvedImages;
                if (productData.imageChanged === false) {
                    resolvedImages = (oldProduct.images && oldProduct.images.length > 0)
                        ? oldProduct.images
                        : (oldProduct.image ? [oldProduct.image] : ['/assets/Reve_logo.png']);
                } else if (Array.isArray(productData.images) && productData.images.length > 0) {
                    resolvedImages = [productData.images[0], ...(oldProduct.images || []).slice(1)];
                } else {
                    resolvedImages = (oldProduct.images && oldProduct.images.length > 0)
                        ? oldProduct.images
                        : ['/assets/Reve_logo.png'];
                }

                const { imageChanged: _ignoreImgFlag, ...cleanProductData } = productData;

                products[index] = {
                    ...oldProduct,
                    ...cleanProductData,
                    id: targetId,
                    sku: sku,
                    name: productData.name.trim(),
                    category: productData.category,
                    categoryName: getCategoryName(productData.category),
                    description: productData.description || '',
                    basePrice: basePrice,
                    costPrice: costPrice,
                    costEstimated: costEstimated,
                    grossProfit: grossProfit,
                    grossMargin: grossMargin,
                    isDrink: isDrink,
                    sizes: updatedSizes,
                    allowedToppings: isDrink ? (productData.allowedToppings || oldProduct.allowedToppings || []) : [],
                    allowedSugar: isDrink ? (productData.allowedSugar || oldProduct.allowedSugar || ['100%', '70%', '50%', '30%', '0%']) : [],
                    allowedIce: isDrink ? (productData.allowedIce || oldProduct.allowedIce || ['100%', '70%', '50%', '0%']) : [],
                    images: resolvedImages,
                    status: productData.status || oldProduct.status || 'ACTIVE',
                    // Luôn bảo toàn tồn kho khả dụng khi lưu thông tin sản phẩm
                    stockQuantity: (oldProduct.stockQuantity !== undefined ? Number(oldProduct.stockQuantity) : 0),
                    updatedAt: new Date().toISOString()
                };

                safeSetStorage(STORAGE_KEYS.PRODUCTS, products);

                // Ghi nhật ký kiểm toán (Audit Log)
                this.logActivity({
                    actionType: 'UPDATE_PRODUCT',
                    actionDesc: `Cập nhật thông tin sản phẩm "${products[index].name}" (SKU: ${sku})`,
                    targetType: 'PRODUCT',
                    targetId: targetId,
                    targetName: products[index].name,
                    result: 'SUCCESS',
                    metadata: { sku, basePrice, costPrice, grossMargin }
                });

                if (priceChanged) {
                    this.logActivity({
                        actionType: 'UPDATE_PRODUCT_PRICE',
                        actionDesc: `Điều chỉnh giá sản phẩm "${products[index].name}": ${oldProduct.basePrice.toLocaleString('vi-VN')}đ ➔ ${basePrice.toLocaleString('vi-VN')}đ`,
                        targetType: 'PRODUCT',
                        targetId: targetId,
                        targetName: products[index].name,
                        result: 'SUCCESS',
                        metadata: { oldPrice: oldProduct.basePrice, newPrice: basePrice, oldMargin: oldProduct.grossMargin, newMargin: grossMargin }
                    });
                }

                return products[index];
            } else {
                // Tạo mới sản phẩm
                const newId = products.length > 0 ? Math.max(...products.map(p => Number(p.id) || 0)) + 1 : 1;
                if (!sku) sku = `REV-PRD-${String(newId).padStart(3, '0')}`;

                if (products.some(p => p.sku === sku)) {
                    throw new Error(`Mã SKU "${sku}" đã tồn tại trên hệ thống.`);
                }

                const defaultSizes = isDrink ? (productData.sizes || [
                    { id: 'S', name: 'S – Nhỏ', priceAdj: -5000, price: basePrice - 5000, costPrice: Math.round((basePrice - 5000) * 0.42), grossProfit: (basePrice - 5000) - Math.round((basePrice - 5000) * 0.42), grossMargin: Math.round((((basePrice - 5000) - Math.round((basePrice - 5000) * 0.42)) / (basePrice - 5000)) * 1000) / 10 },
                    { id: 'M', name: 'M – Vừa', priceAdj: 0, price: basePrice, costPrice: costPrice, grossProfit: grossProfit, grossMargin: grossMargin },
                    { id: 'L', name: 'L – Lớn', priceAdj: 10000, price: basePrice + 10000, costPrice: Math.round((basePrice + 10000) * 0.42), grossProfit: (basePrice + 10000) - Math.round((basePrice + 10000) * 0.42), grossMargin: Math.round((((basePrice + 10000) - Math.round((basePrice + 10000) * 0.42)) / (basePrice + 10000)) * 1000) / 10 }
                ]) : [];

                const newProduct = {
                    id: newId,
                    sku: sku,
                    name: productData.name.trim(),
                    slug: productData.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
                    category: productData.category,
                    categoryName: getCategoryName(productData.category),
                    description: productData.description || '',
                    basePrice: basePrice,
                    costPrice: costPrice,
                    costEstimated: costEstimated,
                    grossProfit: grossProfit,
                    grossMargin: grossMargin,
                    isDrink: isDrink,
                    sizes: defaultSizes,
                    allowedToppings: isDrink ? (productData.allowedToppings || []) : [],
                    allowedSugar: isDrink ? (productData.allowedSugar || ['100%', '70%', '50%', '30%', '0%']) : [],
                    allowedIce: isDrink ? (productData.allowedIce || ['100%', '70%', '50%', '0%']) : [],
                    images: productData.images && productData.images.length > 0 ? productData.images : ['/assets/Reve_logo.png'],
                    status: productData.status || 'ACTIVE',
                    stockQuantity: Number(productData.stockQuantity || 0),
                    soldCount: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                if (productData.specification) newProduct.specification = productData.specification;
                if (productData.unit) newProduct.unit = productData.unit;

                products.unshift(newProduct);
                safeSetStorage(STORAGE_KEYS.PRODUCTS, products);

                this.logActivity({
                    actionType: 'ADD_PRODUCT',
                    actionDesc: `Thêm sản phẩm mới "${newProduct.name}" (SKU: ${sku}, Giá: ${basePrice.toLocaleString('vi-VN')}đ)`,
                    targetType: 'PRODUCT',
                    targetId: newId,
                    targetName: newProduct.name,
                    result: 'SUCCESS',
                    metadata: { sku, basePrice, costPrice, grossMargin }
                });

                return newProduct;
            }
        },

        // Kiểm tra điều kiện & dữ liệu phụ thuộc trước khi xóa Sản phẩm / Danh mục / Topping (FE-05B.5)
        checkDeleteEligibility: async function (entityType, id) {
            const typeUpper = String(entityType || '').toUpperCase();
            const reasons = [];
            const recommendations = [];
            let target = null;
            let deniedReasonCode = null;

            // 1. Kiểm tra quyền của người thực hiện
            const permCheck = checkCatalogDeletePermission(this.getCurrentAdmin());
            if (!permCheck.allowed) {
                deniedReasonCode = 'PERMISSION_DENIED';
                reasons.push({
                    code: 'PERMISSION_DENIED',
                    title: 'Không đủ quyền thực hiện',
                    detail: permCheck.reason
                });
            }

            // 2. Xác minh khả năng đọc toàn bộ các nguồn dữ liệu liên quan (không giả định đủ điều kiện nếu thiếu/lỗi dữ liệu)
            const productsRes = readVerifiedArray(STORAGE_KEYS.PRODUCTS, { label: 'Danh sách sản phẩm' });
            const categoriesRes = readVerifiedArray(STORAGE_KEYS.CATEGORIES, { label: 'Danh sách danh mục' });
            const toppingsRes = readVerifiedArray(STORAGE_KEYS.TOPPINGS, { label: 'Danh sách topping' });
            const ordersRes = readVerifiedArray(STORAGE_KEYS.ORDERS, { label: 'Lịch sử đơn hàng', allowNull: false });
            const inventoryRes = readVerifiedArray(STORAGE_KEYS.INVENTORY, { label: 'Dữ liệu tồn kho' });
            const movementsRes = readVerifiedArray(STORAGE_KEYS.MOVEMENTS, { label: 'Nhật ký nhập/xuất kho' });
            const vouchersRes = readVerifiedArray(STORAGE_KEYS.VOUCHERS, {
                label: 'Danh sách khuyến mãi',
                fallbackArray: (typeof PROMO_VOUCHERS !== 'undefined' && Array.isArray(PROMO_VOUCHERS)) ? PROMO_VOUCHERS : null
            });
            const combosRes = readVerifiedArray('reve_combos', {
                label: 'Danh sách Combo',
                fallbackArray: (typeof DEFAULT_COMBOS !== 'undefined' && Array.isArray(DEFAULT_COMBOS)) ? DEFAULT_COMBOS : null
            });
            const loyaltyGiftsRes = readVerifiedArray('reve_loyalty_gifts', {
                label: 'Danh mục quà đổi điểm',
                fallbackArray: (typeof DEFAULT_REDEEM_GIFTS !== 'undefined' && Array.isArray(DEFAULT_REDEEM_GIFTS)) ? DEFAULT_REDEEM_GIFTS : null
            });
            const loyaltyRedemptionsRes = readVerifiedArray('reve_loyalty_redemptions', {
                label: 'Lịch sử đổi quà',
                allowMissingKey: true
            });

            const unverifiedSources = [
                productsRes, categoriesRes, toppingsRes, ordersRes,
                inventoryRes, movementsRes, vouchersRes, combosRes,
                loyaltyGiftsRes, loyaltyRedemptionsRes
            ].filter(r => !r.verified);

            if (typeof FLASH_SALE_CONFIG === 'undefined') {
                unverifiedSources.push({ verified: false, error: 'Chưa xác minh được dữ liệu cấu hình Flash Sale.' });
            }

            if (unverifiedSources.length > 0) {
                reasons.push({
                    code: 'UNVERIFIED_DATA',
                    title: 'Chưa kiểm tra được đầy đủ dữ liệu liên quan',
                    detail: unverifiedSources.map(u => u.error).join(' ') + ' Hệ thống không cho phép xóa để đảm bảo an toàn dữ liệu.'
                });
            }

            const products = productsRes.verified ? productsRes.data : [];
            const categories = categoriesRes.verified ? categoriesRes.data : [];
            const toppings = toppingsRes.verified ? toppingsRes.data : [];
            const orders = ordersRes.verified ? ordersRes.data : [];
            const inventory = inventoryRes.verified ? inventoryRes.data : [];
            const movements = movementsRes.verified ? movementsRes.data : [];
            const vouchers = vouchersRes.verified ? vouchersRes.data : [];
            const combos = combosRes.verified ? combosRes.data : [];
            const loyaltyGifts = loyaltyGiftsRes.verified ? loyaltyGiftsRes.data : [];
            const loyaltyRedemptions = loyaltyRedemptionsRes.verified ? loyaltyRedemptionsRes.data : [];
            const flashSaleItems = (typeof FLASH_SALE_CONFIG !== 'undefined' && FLASH_SALE_CONFIG && Array.isArray(FLASH_SALE_CONFIG.items))
                ? FLASH_SALE_CONFIG.items
                : [];

            
            // FE-05I: Kiểm tra điều kiện xóa chi nhánh
            if (typeUpper === 'BRANCH') {
                const branchesRes = readVerifiedArray(STORAGE_KEYS.BRANCHES, {
                    label: 'Danh sách chi nhánh',
                    fallbackArray: (typeof DEFAULT_BRANCHES !== 'undefined' && Array.isArray(DEFAULT_BRANCHES)) ? DEFAULT_BRANCHES : []
                });
                const branches = branchesRes.verified ? branchesRes.data : ((typeof DEFAULT_BRANCHES !== 'undefined') ? DEFAULT_BRANCHES : []);
                target = branches.find(b => String(b.id) === String(id) || String(b.code).toUpperCase() === String(id).toUpperCase()) || null;

                if (!target) {
                    return {
                        entityType: typeUpper,
                        target: { id, name: `Chi nhánh #${id}` },
                        canDelete: false,
                        deniedReasonCode: 'NOT_FOUND',
                        reasons: [{
                            code: 'NOT_FOUND',
                            title: 'Không tìm thấy chi nhánh',
                            detail: `Không tồn tại chi nhánh với mã hoặc ID "${id}" trong hệ thống.`
                        }],
                        recommendations: [],
                        suggestedStatusAction: null
                    };
                }

                const isProtected = target.isProtected || ['HCM-01', 'HCM-02', 'HCM-03', 'HN-01', 'DN-01', 'HN-02'].includes(target.code);

                if (isProtected) {
                    deniedReasonCode = 'SYSTEM_CORE_ENTITY';
                    reasons.push({
                        code: 'SYSTEM_CORE_ENTITY',
                        title: 'Chi nhánh thuộc hệ thống cố định 6 điểm bán toàn chuỗi',
                        detail: `Chi nhánh "${target.name}" (${target.code}) là 1 trong 6 chi nhánh gốc của Rêve Café & Tea, đã phát sinh lịch sử đơn hàng, dữ liệu tồn kho, phân bổ nhân sự (${target.staffCount || 0} nhân viên), mặt bằng và cấu hình bảng giá đa thị trường.`
                    });
                    reasons.push({
                        code: 'OPERATION_LOCKED',
                        title: 'Không thể xóa vĩnh viễn chi nhánh chuỗi',
                        detail: 'Hệ thống bảo vệ tính toàn vẹn dữ liệu, nghiêm cấm xóa vĩnh viễn chi nhánh đã phát sinh giao dịch. Vui lòng chuyển trạng thái sang "Ngừng hoạt động" nếu cần tạm dừng kinh doanh.'
                    });
                    recommendations.push('Chuyển trạng thái hoạt động của chi nhánh sang "Ngừng hoạt động" (INACTIVE).');
                    recommendations.push('Điều chuyển nhân viên và xử lý tồn kho trước khi tạm dừng chi nhánh.');
                }

                // Nếu là chi nhánh thử nghiệm mới tạo: Kiểm tra xem có đơn hàng liên kết không
                if (!isProtected) {
                    const orders = ordersRes.verified ? ordersRes.data : [];
                    const relatedOrders = orders.filter(o => o.branchId === target.id || o.branchCode === target.code);
                    if (relatedOrders.length > 0) {
                        deniedReasonCode = 'HAS_ORDERS';
                        reasons.push({
                            code: 'HAS_ORDERS',
                            title: 'Chi nhánh đã phát sinh đơn hàng',
                            detail: `Chi nhánh "${target.name}" đã phát sinh ${relatedOrders.length} đơn hàng trong hệ thống. Không thể xóa để đảm bảo toàn vẹn chứng từ.`
                        });
                        recommendations.push('Chuyển trạng thái chi nhánh sang "Ngừng hoạt động" thay vì xóa.');
                    }
                }

                const canDelete = reasons.length === 0;

                return {
                    entityType: typeUpper,
                    target: { id: target.id, code: target.code, name: target.name },
                    canDelete,
                    deniedReasonCode,
                    reasons,
                    recommendations,
                    suggestedStatusAction: (!canDelete && target.status === 'ACTIVE')
                        ? { action: 'DEACTIVATE', label: 'Chuyển sang "Ngừng hoạt động"', title: 'Tạm ngừng hoạt động' }
                        : null
                };
            }

            if (typeUpper === 'PRODUCT') {
                target = products.find(p => Number(p.id) === Number(id)) || null;
                if (!target) {
                    return {
                        entityType: 'PRODUCT',
                        target: null,
                        canDelete: false,
                        deniedReasonCode: 'NOT_FOUND',
                        reasons: [{ code: 'NOT_FOUND', title: 'Không tìm thấy sản phẩm', detail: 'Sản phẩm không còn tồn tại trong hệ thống.' }],
                        recommendations: [],
                        suggestedStatusAction: null
                    };
                }

                const numId = Number(target.id);
                const prodNameLower = (target.name || '').trim().toLowerCase();
                const prodSkuUpper = (target.sku || '').trim().toUpperCase();
                const unit = target.unit || getProductUnitByCategory(target.category);

                // Kiểm tra lịch sử đơn hàng (bao gồm cả món đơn và món trong Combo đã đặt)
                const matchedOrderCodes = [];
                orders.forEach(o => {
                    if (!Array.isArray(o.items)) return;
                    const matched = o.items.some(it => {
                        if (it.isCombo && Array.isArray(it.comboItems)) {
                            return it.comboItems.some(ci =>
                                Number(ci.productId || ci.id) === numId ||
                                (ci.name && ci.name.trim().toLowerCase() === prodNameLower)
                            );
                        }
                        return Number(it.productId) === numId ||
                            Number(it.id) === numId ||
                            (it.product && (Number(it.product.id) === numId || (it.product.name && it.product.name.trim().toLowerCase() === prodNameLower))) ||
                            (prodSkuUpper && it.sku && String(it.sku).trim().toUpperCase() === prodSkuUpper) ||
                            (it.name && it.name.trim().toLowerCase() === prodNameLower);
                    });
                    if (matched) {
                        matchedOrderCodes.push(o.orderCode || `#${o.id || '?'}`);
                    }
                });

                if (matchedOrderCodes.length > 0) {
                    const sample = matchedOrderCodes.slice(0, 3).join(', ');
                    reasons.push({
                        code: 'ORDER_HISTORY',
                        title: `Đã phát sinh trong ${matchedOrderCodes.length} đơn hàng`,
                        detail: `Sản phẩm đã xuất hiện trong lịch sử đơn hàng (${sample}${matchedOrderCodes.length > 3 ? '...' : ''}). Không thể xóa để bảo toàn lịch sử đơn, giá bán/giá vốn và báo cáo doanh thu.`
                    });
                }

                // Kiểm tra dữ liệu tồn kho khả dụng của sản phẩm
                if (target.stockQuantity === undefined || target.stockQuantity === null || isNaN(Number(target.stockQuantity))) {
                    reasons.push({
                        code: 'UNVERIFIED_DATA',
                        title: 'Chưa xác minh được tồn kho sản phẩm',
                        detail: 'Trường tồn kho hiện tại không xác định. Không giả định tồn kho bằng 0.'
                    });
                } else if (Number(target.stockQuantity) > 0) {
                    reasons.push({
                        code: 'STOCK_REMAINING',
                        title: `Vẫn còn tồn kho khả dụng (${Number(target.stockQuantity)} ${unit})`,
                        detail: `Sản phẩm đang còn ${Number(target.stockQuantity)} ${unit} trong kho. Không thể xóa vĩnh viễn khi còn tồn kho.`
                    });
                }

                // Kiểm tra bảng kho hàng & nhật ký nhập xuất kho
                const matchedInv = inventory.filter(inv =>
                    (prodSkuUpper && inv.sku && String(inv.sku).trim().toUpperCase() === prodSkuUpper) ||
                    (inv.productId !== undefined && Number(inv.productId) === numId) ||
                    (inv.name && inv.name.trim().toLowerCase() === prodNameLower)
                );
                const invWithStock = matchedInv.filter(inv => Number(inv.stockQuantity || 0) > 0);
                if (invWithStock.length > 0) {
                    const invDesc = invWithStock.map(i => `${i.sku}: ${i.stockQuantity} ${i.unit || unit}`).join(', ');
                    reasons.push({
                        code: 'INVENTORY_LINK',
                        title: 'Còn tồn kho trong sổ Kho hàng',
                        detail: `Sổ Kho hàng vẫn ghi nhận tồn kho liên quan (${invDesc}).`
                    });
                }

                const matchedMovements = movements.filter(m =>
                    (prodSkuUpper && m.sku && String(m.sku).trim().toUpperCase() === prodSkuUpper) ||
                    (m.productId !== undefined && Number(m.productId) === numId)
                );
                if (matchedMovements.length > 0) {
                    reasons.push({
                        code: 'INVENTORY_LINK',
                        title: `Đã có ${matchedMovements.length} phiếu nhập/xuất kho`,
                        detail: `Sản phẩm có lịch sử biến động kho (${matchedMovements[0].id}). Cần bảo toàn lịch sử kiểm kê.`
                    });
                }

                // Kiểm tra liên kết Combo
                const matchedCombos = combos.filter(c =>
                    Array.isArray(c.items) && c.items.some(ci =>
                        Number(ci.productId || ci.id) === numId ||
                        (ci.name && ci.name.trim().toLowerCase() === prodNameLower)
                    )
                );
                if (matchedCombos.length > 0) {
                    const comboNames = matchedCombos.slice(0, 3).map(c => c.name).join(', ');
                    reasons.push({
                        code: 'COMBO_LINK',
                        title: `Đang thuộc ${matchedCombos.length} gói Combo`,
                        detail: `Sản phẩm là thành phần của Combo: ${comboNames}${matchedCombos.length > 3 ? '...' : ''}.`
                    });
                }

                // Kiểm tra liên kết Khuyến mãi / Flash Sale
                const matchedFlash = flashSaleItems.filter(fs => Number(fs.productId) === numId);
                const matchedVouchers = vouchers.filter(v => {
                    const prodIds = v.applicableProducts || v.productIds || v.targetProductIds || [];
                    return Array.isArray(prodIds) && prodIds.some(pid =>
                        Number(pid) === numId || (prodSkuUpper && String(pid).trim().toUpperCase() === prodSkuUpper)
                    );
                });
                if (matchedFlash.length > 0 || matchedVouchers.length > 0) {
                    const promoParts = [];
                    if (matchedFlash.length > 0) promoParts.push('Flash Sale Giờ Vàng');
                    if (matchedVouchers.length > 0) promoParts.push(`Voucher (${matchedVouchers.map(v => v.code).join(', ')})`);
                    reasons.push({
                        code: 'PROMOTION_LINK',
                        title: 'Đang liên kết chương trình Khuyến mãi',
                        detail: `Sản phẩm đang gắn với ${promoParts.join(' và ')}.`
                    });
                }

                // Kiểm tra liên kết Quà đổi điểm Loyalty (dữ liệu phụ thuộc trong phạm vi hiện tại)
                const matchedGifts = loyaltyGifts.filter(g => Number(g.productId) === numId);
                const matchedGiftIds = new Set(matchedGifts.map(g => g.id));
                const matchedRedemptions = loyaltyRedemptions.filter(r =>
                    Number(r.productId) === numId || (r.giftId && matchedGiftIds.has(r.giftId))
                );
                if (matchedGifts.length > 0 || matchedRedemptions.length > 0) {
                    reasons.push({
                        code: 'LOYALTY_GIFT_LINK',
                        title: 'Liên kết chương trình Điểm & Đổi quà',
                        detail: `Sản phẩm đang nằm trong danh mục quà đổi điểm (${matchedGifts.map(g => g.name).join(', ') || 'Loyalty'}).`
                    });
                }

                if (reasons.length > 0 && permCheck.allowed) {
                    recommendations.push('Chuyển trạng thái sản phẩm sang "Ngừng bán" (INACTIVE) thay vì xóa vĩnh viễn để bảo toàn lịch sử đơn hàng, giá vốn và báo cáo doanh thu.');
                    if (matchedCombos.length > 0 || matchedFlash.length > 0 || matchedVouchers.length > 0 || matchedGifts.length > 0) {
                        recommendations.push('Hệ thống không tự động xóa dây chuyền các Combo hoặc Khuyến mãi liên quan. Vui lòng gỡ liên kết thủ công nếu không còn sử dụng.');
                    }
                    if (Number(target.stockQuantity || 0) > 0) {
                        recommendations.push('Điều chỉnh hoặc xuất hết tồn kho tại phân hệ Kho hàng trước khi xem xét lưu trữ.');
                    }
                }

                return {
                    entityType: 'PRODUCT',
                    target: { ...target, unit },
                    canDelete: reasons.length === 0,
                    deniedReasonCode,
                    reasons,
                    recommendations,
                    suggestedStatusAction: (permCheck.allowed && target.status !== 'INACTIVE')
                        ? { label: 'Chuyển sang Ngừng bán', targetStatus: 'INACTIVE' }
                        : null
                };
            }

            if (typeUpper === 'CATEGORY') {
                target = categories.find(c => c.id === Number(id) || c.slug === id) || null;
                if (!target) {
                    return {
                        entityType: 'CATEGORY',
                        target: null,
                        canDelete: false,
                        deniedReasonCode: 'NOT_FOUND',
                        reasons: [{ code: 'NOT_FOUND', title: 'Không tìm thấy danh mục', detail: 'Danh mục không còn tồn tại trong hệ thống.' }],
                        recommendations: [],
                        suggestedStatusAction: null
                    };
                }

                // Quan hệ Danh mục -> Sản phẩm
                const childProducts = products.filter(p => p.category === target.slug || p.category === target.id);
                if (childProducts.length > 0) {
                    const sample = childProducts.slice(0, 3).map(p => p.name).join(', ');
                    reasons.push({
                        code: 'CATEGORY_PRODUCTS',
                        title: `Danh mục đang chứa ${childProducts.length} sản phẩm`,
                        detail: `Bao gồm: ${sample}${childProducts.length > 3 ? '...' : ''}. Cần chuyển các sản phẩm này sang danh mục khác trước.`
                    });
                }

                // Quan hệ Danh mục -> Topping
                const linkedToppings = toppings.filter(t => Array.isArray(t.applicableCategories) && t.applicableCategories.includes(target.slug));
                if (linkedToppings.length > 0) {
                    const sample = linkedToppings.slice(0, 3).map(t => t.name).join(', ');
                    reasons.push({
                        code: 'CATEGORY_TOPPINGS',
                        title: `Có ${linkedToppings.length} topping đang áp dụng cho danh mục này`,
                        detail: `Bao gồm: ${sample}${linkedToppings.length > 3 ? '...' : ''}.`
                    });
                }

                // Quan hệ Danh mục -> Khuyến mãi / Voucher áp dụng riêng theo danh mục
                const linkedVouchers = vouchers.filter(v =>
                    Array.isArray(v.applicableCategories) && v.applicableCategories.includes(target.slug)
                );
                if (linkedVouchers.length > 0) {
                    reasons.push({
                        code: 'PROMOTION_LINK',
                        title: `Đang gắn với ${linkedVouchers.length} mã khuyến mãi`,
                        detail: `Voucher áp dụng theo danh mục này: ${linkedVouchers.map(v => v.code).join(', ')}.`
                    });
                }

                // Kiểm tra lịch sử đơn hàng có gắn category trực tiếp
                const catOrdersCount = orders.filter(o =>
                    Array.isArray(o.items) && o.items.some(it =>
                        it.category === target.slug || (it.product && it.product.category === target.slug)
                    )
                ).length;
                if (catOrdersCount > 0) {
                    reasons.push({
                        code: 'ORDER_HISTORY',
                        title: `Đã phát sinh trong ${catOrdersCount} đơn hàng`,
                        detail: 'Lịch sử đơn hàng có món gắn trực tiếp mã danh mục này.'
                    });
                }

                if (reasons.length > 0 && permCheck.allowed) {
                    recommendations.push('Chuyển trạng thái danh mục sang "Tạm ẩn" (INACTIVE) thay vì xóa vĩnh viễn.');
                    recommendations.push('Nếu muốn xóa hẳn danh mục này, hãy chuyển toàn bộ sản phẩm và gỡ liên kết topping/khuyến mãi trước.');
                }

                return {
                    entityType: 'CATEGORY',
                    target,
                    canDelete: reasons.length === 0,
                    deniedReasonCode,
                    reasons,
                    recommendations,
                    suggestedStatusAction: (permCheck.allowed && target.status !== 'INACTIVE')
                        ? { label: 'Chuyển sang Tạm ẩn', targetStatus: 'INACTIVE' }
                        : null
                };
            }

            if (typeUpper === 'TOPPING') {
                target = toppings.find(t => t.id === id) || null;
                if (!target) {
                    return {
                        entityType: 'TOPPING',
                        target: null,
                        canDelete: false,
                        deniedReasonCode: 'NOT_FOUND',
                        reasons: [{ code: 'NOT_FOUND', title: 'Không tìm thấy topping', detail: 'Topping không còn tồn tại trong hệ thống.' }],
                        recommendations: [],
                        suggestedStatusAction: null
                    };
                }

                const topNameLower = (target.name || '').trim().toLowerCase();

                // 1. Quan hệ Topping -> Sản phẩm
                const refProducts = products.filter(p => Array.isArray(p.allowedToppings) && p.allowedToppings.includes(target.id));
                if (refProducts.length > 0) {
                    const sampleNames = refProducts.slice(0, 3).map(p => p.name).join(', ');
                    reasons.push({
                        code: 'PRODUCT_TOPPING_REF',
                        title: `Đang được tham chiếu bởi ${refProducts.length} sản phẩm`,
                        detail: `Topping đang được bật cho: ${sampleNames}${refProducts.length > 3 ? '...' : ''}.`
                    });
                }

                // 2. Lịch sử đơn hàng (bao gồm trực tiếp trên item và bên trong combo)
                const topOrderCodes = [];
                orders.forEach(o => {
                    if (!Array.isArray(o.items)) return;
                    const hit = o.items.some(it => {
                        const directToppings = Array.isArray(it.toppings) ? it.toppings : [];
                        const directHit = directToppings.some(top =>
                            top.id === target.id || (top.name && top.name.trim().toLowerCase() === topNameLower)
                        );
                        const idsHit = Array.isArray(it.toppingIds) && it.toppingIds.includes(target.id);
                        const comboHit = it.isCombo && Array.isArray(it.comboItems) && it.comboItems.some(ci =>
                            Array.isArray(ci.toppings) && ci.toppings.some(top =>
                                top.id === target.id || (top.name && top.name.trim().toLowerCase() === topNameLower)
                            )
                        );
                        return directHit || idsHit || comboHit;
                    });
                    if (hit) topOrderCodes.push(o.orderCode || `#${o.id || '?'}`);
                });
                if (topOrderCodes.length > 0) {
                    const sample = topOrderCodes.slice(0, 3).join(', ');
                    reasons.push({
                        code: 'ORDER_HISTORY',
                        title: `Đã phát sinh trong ${topOrderCodes.length} đơn hàng`,
                        detail: `Topping đã xuất hiện trong lịch sử đơn (${sample}${topOrderCodes.length > 3 ? '...' : ''}). Không thể xóa để bảo toàn dữ liệu kế toán.`
                    });
                }

                // 3. Tồn kho topping / nguyên vật liệu liên quan
                if (target.stockQuantity !== undefined && Number(target.stockQuantity) > 0) {
                    reasons.push({
                        code: 'STOCK_REMAINING',
                        title: `Còn tồn kho (${target.stockQuantity})`,
                        detail: `Topping vẫn còn tồn kho khả dụng (${target.stockQuantity}).`
                    });
                }
                const matchedTopInv = inventory.filter(inv =>
                    inv.toppingId === target.id ||
                    (target.sku && inv.sku && String(inv.sku).toUpperCase() === String(target.sku).toUpperCase()) ||
                    (inv.name && inv.name.trim().toLowerCase() === topNameLower)
                );
                if (matchedTopInv.some(inv => Number(inv.stockQuantity || 0) > 0)) {
                    reasons.push({
                        code: 'INVENTORY_LINK',
                        title: 'Liên kết tồn kho nguyên liệu',
                        detail: `Còn tồn kho liên quan trong sổ Kho hàng (${matchedTopInv.map(i => i.sku).join(', ')}).`
                    });
                }

                // 4. Liên kết Combo & Khuyến mãi
                const comboTopRefs = combos.filter(c =>
                    Array.isArray(c.items) && c.items.some(ci =>
                        Array.isArray(ci.allowedToppings) && ci.allowedToppings.includes(target.id)
                    )
                );
                if (comboTopRefs.length > 0) {
                    reasons.push({
                        code: 'COMBO_LINK',
                        title: `Đang liên kết với ${comboTopRefs.length} gói Combo`,
                        detail: `Topping đang được cấu hình trong Combo: ${comboTopRefs.map(c => c.name).join(', ')}.`
                    });
                }
                const promoTopRefs = vouchers.filter(v =>
                    Array.isArray(v.applicableToppings) && v.applicableToppings.includes(target.id)
                );
                if (promoTopRefs.length > 0) {
                    reasons.push({
                        code: 'PROMOTION_LINK',
                        title: 'Đang liên kết chương trình Khuyến mãi',
                        detail: `Voucher áp dụng cho topping này: ${promoTopRefs.map(v => v.code).join(', ')}.`
                    });
                }

                if (reasons.length > 0 && permCheck.allowed) {
                    recommendations.push('Chuyển trạng thái topping sang "Tạm ngưng phục vụ" (INACTIVE) thay vì xóa vĩnh viễn.');
                    if (refProducts.length > 0) {
                        recommendations.push('Hoặc mở từng sản phẩm đang gắn topping này để bỏ chọn liên kết trước nếu chưa có đơn hàng.');
                    }
                }

                return {
                    entityType: 'TOPPING',
                    target,
                    canDelete: reasons.length === 0,
                    deniedReasonCode,
                    reasons,
                    recommendations,
                    suggestedStatusAction: (permCheck.allowed && target.status !== 'INACTIVE')
                        ? { label: 'Chuyển sang Tạm ngưng', targetStatus: 'INACTIVE' }
                        : null
                };
            }

            if (typeUpper === 'COMBO') {
                target = combos.find(c => c.id === id || c.code === id) || null;
                if (!target) {
                    return {
                        entityType: 'COMBO',
                        target: null,
                        canDelete: false,
                        deniedReasonCode: 'NOT_FOUND',
                        reasons: [{ code: 'NOT_FOUND', title: 'Không tìm thấy combo', detail: 'Combo không còn tồn tại trong hệ thống.' }],
                        recommendations: [],
                        suggestedStatusAction: null
                    };
                }

                const targetNameLower = (target.name || '').trim().toLowerCase();
                const targetCodeLower = (target.code || target.id || '').trim().toLowerCase();

                // 1. Kiểm tra lịch sử đơn hàng (FE-05C)
                const matchedOrders = orders.filter(o => {
                    if (!Array.isArray(o.items)) return false;
                    return o.items.some(it => {
                        const itComboId = (it.comboId || '').toString().toLowerCase();
                        const itCode = (it.code || '').toString().toLowerCase();
                        const itId = (it.id || '').toString().toLowerCase();
                        const itName = (it.name || '').trim().toLowerCase();
                        const directHit = itComboId === targetCodeLower || itCode === targetCodeLower || itId === targetCodeLower;
                        const nameHit = (it.isCombo || itComboId) && (itName === targetNameLower);
                        return directHit || nameHit;
                    });
                });

                // Kiểm tra 7 combo hệ thống (đã phát sinh 24 tháng theo Database V2 773.229 đơn)
                const isDefaultSystemCombo = (typeof DEFAULT_COMBOS !== 'undefined' && Array.isArray(DEFAULT_COMBOS))
                    ? DEFAULT_COMBOS.some(dc => dc.id === target.id || dc.code === target.code)
                    : ['combo-nguyen-vi', 'combo-nang-luong', 'combo-eat-clean', 'combo-sang-tao', 'combo-tra-chieu', 'combo-matcha-zen', 'combo-sum-hop'].includes(target.id) || ['combo-nguyen-vi', 'combo-nang-luong', 'combo-eat-clean', 'combo-sang-tao', 'combo-tra-chieu', 'combo-matcha-zen', 'combo-sum-hop'].includes(target.code);

                if (isDefaultSystemCombo || matchedOrders.length > 0) {
                    deniedReasonCode = deniedReasonCode || 'ORDER_HISTORY';
                    const titleText = isDefaultSystemCombo
                        ? 'Combo hệ thống đang lưu hành trong lịch sử giao dịch'
                        : `Đã phát sinh trong ${matchedOrders.length.toLocaleString('vi-VN')} đơn hàng`;
                    const detailText = isDefaultSystemCombo
                        ? 'Gói combo thuộc danh mục chuẩn của hệ thống, đã liên kết với dữ liệu bán hàng 24 tháng. Việc xóa sẽ gây mất toàn vẹn dữ liệu báo cáo kinh doanh. Vui lòng chuyển sang trạng thái "Ngừng kinh doanh" nếu không còn mở bán.'
                        : 'Gói combo này đã được khách hàng đặt mua trong lịch sử giao dịch. Việc xóa sẽ gây mất toàn vẹn báo cáo doanh thu và đối soát kế toán. Vui lòng chuyển sang trạng thái "Ngừng kinh doanh" nếu không còn mở bán.';
                    reasons.push({
                        code: 'ORDER_HISTORY',
                        title: titleText,
                        detail: detailText
                    });
                }

                // 2. Kiểm tra liên kết khuyến mãi / voucher
                const linkedVouchers = vouchers.filter(v =>
                    Array.isArray(v.applicableCombos) && (v.applicableCombos.includes(target.id) || v.applicableCombos.includes(target.code))
                );
                if (linkedVouchers.length > 0) {
                    deniedReasonCode = deniedReasonCode || 'PROMOTION_LINK';
                    reasons.push({
                        code: 'PROMOTION_LINK',
                        title: `Đang liên kết với ${linkedVouchers.length} chương trình khuyến mãi`,
                        detail: `Combo đang được áp dụng mã ưu đãi: ${linkedVouchers.map(v => v.code).join(', ')}.`
                    });
                }

                if (reasons.length > 0 && permCheck.allowed) {
                    recommendations.push('Chuyển trạng thái combo sang "Ngừng kinh doanh" (Tạm ẩn) thay vì xóa vĩnh viễn để bảo toàn lịch sử bán hàng.');
                    if (linkedVouchers.length > 0) {
                        recommendations.push('Gỡ liên kết combo khỏi các voucher khuyến mãi trước nếu muốn ngừng áp dụng giảm giá.');
                    }
                }

                return {
                    entityType: 'COMBO',
                    target,
                    canDelete: reasons.length === 0,
                    deniedReasonCode,
                    reasons,
                    recommendations,
                    suggestedStatusAction: (permCheck.allowed && target.isActive !== false)
                        ? { label: 'Chuyển sang Ngừng kinh doanh', targetStatus: 'INACTIVE' }
                        : null
                };
            }

            return {
                entityType: typeUpper,
                target: null,
                canDelete: false,
                deniedReasonCode: 'INVALID_TYPE',
                reasons: [{ code: 'INVALID_TYPE', title: 'Loại đối tượng không hợp lệ', detail: 'Không xác định được đối tượng cần xóa.' }],
                recommendations: [],
                suggestedStatusAction: null
            };
        },

        deleteProduct: async function (id) {
            await simulateNetworkDelay(200);
            const check = await this.checkDeleteEligibility('PRODUCT', id);
            if (!check.target) {
                throw new Error('Không tìm thấy sản phẩm cần xóa.');
            }
            if (!check.canDelete) {
                const resStatus = check.deniedReasonCode === 'PERMISSION_DENIED' ? 'DENIED_PERMISSION' : 'BLOCKED';
                this.recordDeleteAudit({
                    entityType: 'PRODUCT',
                    target: check.target,
                    result: resStatus,
                    reasons: check.reasons
                });
                throw new Error(check.reasons.map(r => r.detail).join(' '));
            }

            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            const index = products.findIndex(p => p.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy sản phẩm cần xóa.');

            const deleted = products.splice(index, 1)[0];
            safeSetStorage(STORAGE_KEYS.PRODUCTS, products);

            this.logActivity({
                actionType: 'DELETE_PRODUCT',
                actionDesc: `Xóa vĩnh viễn sản phẩm "${deleted.name}" (SKU: ${deleted.sku || deleted.id})`,
                targetType: 'PRODUCT',
                targetId: deleted.id,
                targetName: deleted.name,
                result: 'SUCCESS'
            });

            return deleted;
        },

        toggleProductStatus: async function (id, newStatus = null) {
            await simulateNetworkDelay(150);
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
            const index = products.findIndex(p => p.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy sản phẩm.');

            const p = products[index];
            const oldStatus = p.status;
            if (newStatus) {
                p.status = newStatus;
            } else {
                p.status = (oldStatus === 'ACTIVE') ? 'INACTIVE' : 'ACTIVE';
            }
            p.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEYS.PRODUCTS, products);

            this.logActivity({
                actionType: 'TOGGLE_PRODUCT_STATUS',
                actionDesc: `Đổi trạng thái sản phẩm "${p.name}": ${oldStatus} ➔ ${p.status}`,
                targetType: 'PRODUCT',
                targetId: p.id,
                targetName: p.name,
                result: 'SUCCESS',
                metadata: { oldStatus, newStatus: p.status }
            });

            return p;
        },

        // 4.1. DỊCH VỤ QUẢN LÝ DANH MỤC (FE-05B - Tab Danh mục)
        getCategories: async function (filters = {}) {
            await simulateNetworkDelay(100);
            let categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');

            // Tính toán động số lượng sản phẩm cho từng danh mục
            categories = categories.map(cat => {
                const count = products.filter(p => p.category === cat.slug || p.category === cat.id).length;
                return {
                    ...cat,
                    productCount: count
                };
            });

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                categories = categories.filter(c =>
                    (c.name || '').toLowerCase().includes(s) ||
                    (c.slug || '').toLowerCase().includes(s)
                );
            }

            if (filters.status && filters.status !== 'all') {
                categories = categories.filter(c => c.status === filters.status);
            }

            categories.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
            return categories;
        },

        getCategoryById: async function (id) {
            await simulateNetworkDelay(100);
            const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
            const cat = categories.find(c => c.id === Number(id) || c.slug === id);
            if (!cat) throw new Error('Không tìm thấy danh mục.');
            return cat;
        },

        saveCategory: async function (catData) {
            await simulateNetworkDelay(200);
            const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');

            if (!catData.name || !catData.name.trim()) {
                throw new Error('Tên danh mục không được để trống.');
            }

            const slug = (catData.slug || catData.name).trim().toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

            if (!slug) {
                throw new Error('Mã định danh (Slug) không hợp lệ.');
            }

            if (catData.id) {
                const catId = Number(catData.id);
                const index = categories.findIndex(c => c.id === catId);
                if (index === -1) throw new Error('Không tìm thấy danh mục để cập nhật.');

                if (categories.some(c => c.id !== catId && c.slug === slug)) {
                    throw new Error(`Mã danh mục "${slug}" đã được sử dụng.`);
                }

                categories[index] = {
                    ...categories[index],
                    name: catData.name.trim(),
                    slug: slug,
                    icon: catData.icon || categories[index].icon || 'fa-tag',
                    displayOrder: Number(catData.displayOrder || categories[index].displayOrder || 1),
                    status: catData.status || categories[index].status || 'ACTIVE',
                    description: catData.description || categories[index].description || '',
                    updatedAt: new Date().toISOString()
                };

                safeSetStorage(STORAGE_KEYS.CATEGORIES, categories);

                this.logActivity({
                    actionType: 'UPDATE_CATEGORY',
                    actionDesc: `Cập nhật danh mục "${categories[index].name}" (Slug: ${slug})`,
                    targetType: 'CATEGORY',
                    targetId: catId,
                    targetName: categories[index].name,
                    result: 'SUCCESS'
                });

                return categories[index];
            } else {
                if (categories.some(c => c.slug === slug)) {
                    throw new Error(`Mã danh mục "${slug}" đã tồn tại trên hệ thống.`);
                }

                const newId = categories.length > 0 ? Math.max(...categories.map(c => Number(c.id) || 0)) + 1 : 1;
                const newCat = {
                    id: newId,
                    name: catData.name.trim(),
                    slug: slug,
                    icon: catData.icon || 'fa-tag',
                    displayOrder: Number(catData.displayOrder || categories.length + 1),
                    status: catData.status || 'ACTIVE',
                    description: catData.description || '',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                categories.push(newCat);
                safeSetStorage(STORAGE_KEYS.CATEGORIES, categories);

                this.logActivity({
                    actionType: 'ADD_CATEGORY',
                    actionDesc: `Thêm danh mục mới "${newCat.name}" (Slug: ${slug})`,
                    targetType: 'CATEGORY',
                    targetId: newId,
                    targetName: newCat.name,
                    result: 'SUCCESS'
                });

                return newCat;
            }
        },

        toggleCategoryStatus: async function (id, newStatus = null) {
            await simulateNetworkDelay(150);
            const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
            const index = categories.findIndex(c => c.id === Number(id) || c.slug === id);
            if (index === -1) throw new Error('Không tìm thấy danh mục.');

            const cat = categories[index];
            const oldStatus = cat.status || 'ACTIVE';
            cat.status = newStatus || (oldStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
            cat.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEYS.CATEGORIES, categories);

            this.logActivity({
                actionType: 'TOGGLE_CATEGORY_STATUS',
                actionDesc: `Đổi trạng thái danh mục "${cat.name}": ${oldStatus} ➔ ${cat.status}`,
                targetType: 'CATEGORY',
                targetId: cat.id,
                targetName: cat.name,
                result: 'SUCCESS',
                metadata: { oldStatus, newStatus: cat.status }
            });

            return cat;
        },

        deleteCategory: async function (id) {
            await simulateNetworkDelay(200);
            const check = await this.checkDeleteEligibility('CATEGORY', id);
            if (!check.target) {
                throw new Error('Không tìm thấy danh mục cần xóa.');
            }
            if (!check.canDelete) {
                const resStatus = check.deniedReasonCode === 'PERMISSION_DENIED' ? 'DENIED_PERMISSION' : 'BLOCKED';
                this.recordDeleteAudit({
                    entityType: 'CATEGORY',
                    target: check.target,
                    result: resStatus,
                    reasons: check.reasons
                });
                throw new Error(check.reasons.map(r => r.detail).join(' '));
            }

            const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
            const index = categories.findIndex(c => c.id === Number(id) || c.slug === id);
            if (index === -1) throw new Error('Không tìm thấy danh mục cần xóa.');

            const deleted = categories.splice(index, 1)[0];
            safeSetStorage(STORAGE_KEYS.CATEGORIES, categories);

            this.logActivity({
                actionType: 'DELETE_CATEGORY',
                actionDesc: `Xóa vĩnh viễn danh mục "${deleted.name}" khỏi hệ thống`,
                targetType: 'CATEGORY',
                targetId: deleted.id,
                targetName: deleted.name,
                result: 'SUCCESS'
            });

            return deleted;
        },

        // 4.2. DỊCH VỤ QUẢN LÝ TOPPING (FE-05B - Tab Topping)
        getToppings: async function (filters = {}) {
            await simulateNetworkDelay(100);
            let toppings = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPINGS) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                toppings = toppings.filter(t =>
                    (t.name || '').toLowerCase().includes(s) ||
                    (t.id || '').toLowerCase().includes(s)
                );
            }

            if (filters.status && filters.status !== 'all') {
                toppings = toppings.filter(t => t.status === filters.status);
            }

            return toppings;
        },

        getToppingById: async function (id) {
            await simulateNetworkDelay(100);
            const toppings = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPINGS) || '[]');
            const topping = toppings.find(t => t.id === id);
            if (!topping) throw new Error('Không tìm thấy topping.');
            return topping;
        },

        saveTopping: async function (toppingData) {
            await simulateNetworkDelay(200);
            const toppings = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPINGS) || '[]');

            if (!toppingData.name || !toppingData.name.trim()) {
                throw new Error('Tên topping không được để trống.');
            }

            const price = Number(toppingData.price);
            if (isNaN(price) || price <= 0) {
                throw new Error('Giá bán topping phải lớn hơn 0đ.');
            }

            const costPrice = Number(toppingData.costPrice);
            if (isNaN(costPrice) || costPrice <= 0) {
                throw new Error('Giá vốn topping phải lớn hơn 0đ.');
            }

            if (price <= costPrice) {
                throw new Error('Giá bán topping phải lớn hơn giá vốn.');
            }

            const grossProfit = price - costPrice;
            const grossMargin = Math.round(((grossProfit / price) * 100) * 10) / 10;

            const toppingId = toppingData.id ? toppingData.id.trim() : toppingData.name.trim().toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

            const index = toppings.findIndex(t => t.id === toppingId);
            if (index > -1 && toppingData.isEdit) {
                // Bảo toàn ảnh hiện có nếu người dùng không thay đổi (FE-05B.5)
                const resolvedImage = toppingData.imageChanged === false
                    ? (toppings[index].image || 'assets/images/products/topping/tran-chau-den.png')
                    : (toppingData.image || toppings[index].image || 'assets/images/products/topping/tran-chau-den.png');

                toppings[index] = {
                    ...toppings[index],
                    name: toppingData.name.trim(),
                    price: price,
                    costPrice: costPrice,
                    grossProfit: grossProfit,
                    grossMargin: grossMargin,
                    image: resolvedImage,
                    status: toppingData.status || toppings[index].status || 'ACTIVE',
                    applicableCategories: toppingData.applicableCategories || ['ca-phe', 'tra'],
                    updatedAt: new Date().toISOString()
                };

                safeSetStorage(STORAGE_KEYS.TOPPINGS, toppings);

                this.logActivity({
                    actionType: 'UPDATE_TOPPING',
                    actionDesc: `Cập nhật topping "${toppings[index].name}" (Giá: ${price.toLocaleString('vi-VN')}đ, Vốn: ${costPrice.toLocaleString('vi-VN')}đ)`,
                    targetType: 'TOPPING',
                    targetId: toppingId,
                    targetName: toppings[index].name,
                    result: 'SUCCESS'
                });

                return toppings[index];
            } else {
                if (toppings.some(t => t.id === toppingId)) {
                    throw new Error(`Mã topping "${toppingId}" đã tồn tại trên hệ thống.`);
                }

                const newTopping = {
                    id: toppingId,
                    name: toppingData.name.trim(),
                    price: price,
                    costPrice: costPrice,
                    grossProfit: grossProfit,
                    grossMargin: grossMargin,
                    image: toppingData.image || 'assets/images/products/topping/tran-chau-den.png',
                    status: toppingData.status || 'ACTIVE',
                    applicableCategories: toppingData.applicableCategories || ['ca-phe', 'tra'],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                toppings.push(newTopping);
                safeSetStorage(STORAGE_KEYS.TOPPINGS, toppings);

                this.logActivity({
                    actionType: 'ADD_TOPPING',
                    actionDesc: `Thêm topping mới "${newTopping.name}" (Giá: ${price.toLocaleString('vi-VN')}đ)`,
                    targetType: 'TOPPING',
                    targetId: toppingId,
                    targetName: newTopping.name,
                    result: 'SUCCESS'
                });

                return newTopping;
            }
        },

        deleteTopping: async function (id) {
            await simulateNetworkDelay(200);
            const check = await this.checkDeleteEligibility('TOPPING', id);
            if (!check.target) {
                throw new Error('Không tìm thấy topping cần xóa.');
            }
            if (!check.canDelete) {
                const resStatus = check.deniedReasonCode === 'PERMISSION_DENIED' ? 'DENIED_PERMISSION' : 'BLOCKED';
                this.recordDeleteAudit({
                    entityType: 'TOPPING',
                    target: check.target,
                    result: resStatus,
                    reasons: check.reasons
                });
                throw new Error(check.reasons.map(r => r.detail).join(' '));
            }

            const toppings = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPINGS) || '[]');
            const index = toppings.findIndex(t => t.id === id);
            if (index === -1) throw new Error('Không tìm thấy topping cần xóa.');

            const deleted = toppings.splice(index, 1)[0];
            safeSetStorage(STORAGE_KEYS.TOPPINGS, toppings);

            this.logActivity({
                actionType: 'DELETE_TOPPING',
                actionDesc: `Xóa vĩnh viễn topping "${deleted.name}" khỏi hệ thống`,
                targetType: 'TOPPING',
                targetId: deleted.id,
                targetName: deleted.name,
                result: 'SUCCESS'
            });

            return deleted;
        },

        toggleToppingStatus: async function (id, newStatus = null) {
            await simulateNetworkDelay(150);
            const toppings = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOPPINGS) || '[]');
            const index = toppings.findIndex(t => t.id === id);
            if (index === -1) throw new Error('Không tìm thấy topping.');

            const t = toppings[index];
            const oldStatus = t.status;
            t.status = newStatus || (oldStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
            t.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEYS.TOPPINGS, toppings);

            this.logActivity({
                actionType: 'TOGGLE_TOPPING_STATUS',
                actionDesc: `Đổi trạng thái topping "${t.name}": ${oldStatus} ➔ ${t.status}`,
                targetType: 'TOPPING',
                targetId: t.id,
                targetName: t.name,
                result: 'SUCCESS'
            });

            return t;
        },

        // 4.3. DỊCH VỤ QUẢN LÝ COMBO RÊVE (FE-05C)
        getCombos: async function (filters = {}) {
            await simulateNetworkDelay(100);
            let combos = [];
            try {
                combos = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMBOS) || '[]');
            } catch (e) {
                combos = [];
            }
            if (!Array.isArray(combos) || combos.length === 0) {
                combos = (typeof DEFAULT_COMBOS !== 'undefined' && Array.isArray(DEFAULT_COMBOS))
                    ? JSON.parse(JSON.stringify(DEFAULT_COMBOS))
                    : ((typeof COMBOS_CONFIG !== 'undefined' && Array.isArray(COMBOS_CONFIG)) ? JSON.parse(JSON.stringify(COMBOS_CONFIG)) : []);
                safeSetStorage(STORAGE_KEYS.COMBOS, combos);
            }

            const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');

            // Tính toán số liệu thương mại & trạng thái thành phần cho từng combo
            const calculatedCombos = combos.map(combo => {
                let regularTotal = 0;
                let costTotal = 0;
                let hasCogsData = true;
                let componentAvailability = 'AVAILABLE'; // 'AVAILABLE' | 'INACTIVE_COMPONENT' | 'OUT_OF_STOCK'
                let inactiveItems = [];
                let outOfStockItems = [];

                const resolvedItems = (combo.items || []).map(item => {
                    const p = products.find(prod => Number(prod.id) === Number(item.productId));
                    let itemRetail = item.regularPrice || 0;
                    let itemCost = null;

                    if (p) {
                        // Trạng thái sản phẩm thành phần
                        if (p.status === 'INACTIVE') {
                            inactiveItems.push(p.name);
                        } else if (p.status === 'OUT_OF_STOCK' || Number(p.stockQuantity) <= 0) {
                            outOfStockItems.push(p.name);
                        }

                        // Giá bán lẻ & giá vốn theo size
                        if (p.sizes && Array.isArray(p.sizes) && p.sizes.length > 0 && item.size) {
                            const sObj = p.sizes.find(s => s.id === item.size || s.name === item.size);
                            if (sObj) {
                                itemRetail = Number(sObj.price) || Number(p.basePrice) || 0;
                                if (sObj.costPrice !== undefined && sObj.costPrice !== null) {
                                    itemCost = Number(sObj.costPrice);
                                }
                            } else {
                                itemRetail = Number(p.basePrice) || 0;
                                if (p.costPrice !== undefined && p.costPrice !== null) {
                                    itemCost = Number(p.costPrice);
                                }
                            }
                        } else {
                            itemRetail = Number(p.basePrice) || Number(p.price) || itemRetail;
                            if (p.costPrice !== undefined && p.costPrice !== null) {
                                itemCost = Number(p.costPrice);
                            }
                        }
                    }

                    const qty = Math.max(1, Number(item.quantity) || 1);
                    regularTotal += itemRetail * qty;

                    if (itemCost !== null && !isNaN(itemCost)) {
                        costTotal += itemCost * qty;
                    } else {
                        hasCogsData = false;
                    }

                    return {
                        ...item,
                        resolvedRetailPrice: itemRetail,
                        resolvedCostPrice: itemCost,
                        productName: p ? p.name : (item.name || 'Sản phẩm'),
                        productImage: p ? (p.images ? p.images[0] : p.image) : (item.image || ''),
                        isProductActive: p ? p.status === 'ACTIVE' : true,
                        isProductInStock: p ? (p.status !== 'OUT_OF_STOCK' && Number(p.stockQuantity) > 0) : true
                    };
                });

                if (inactiveItems.length > 0) {
                    componentAvailability = 'INACTIVE_COMPONENT';
                } else if (outOfStockItems.length > 0) {
                    componentAvailability = 'OUT_OF_STOCK';
                }

                const salePrice = Number(combo.comboPrice) || 0;
                if (regularTotal === 0 && combo.regularTotal) {
                    regularTotal = Number(combo.regularTotal) || 0;
                }
                const savedAmount = Math.max(0, regularTotal - salePrice);
                const savedPercent = regularTotal > 0 ? Math.round((savedAmount / regularTotal) * 100) : 0;

                // Doanh thu trước thuế (VAT 8%)
                const preTaxRevenue = Math.round(salePrice / 1.08);
                const grossProfit = hasCogsData ? (preTaxRevenue - costTotal) : null;
                const grossMarginPct = (hasCogsData && preTaxRevenue > 0)
                    ? Math.round(((grossProfit / preTaxRevenue) * 100) * 10) / 10
                    : null;

                // Cảnh báo thương mại
                const isNegativeSavings = salePrice >= regularTotal && regularTotal > 0;
                const isBelowCost = hasCogsData && (salePrice < costTotal);
                const isLowMargin = hasCogsData && grossMarginPct !== null && (grossMarginPct < 35);

                return {
                    ...combo,
                    items: resolvedItems,
                    regularTotal,
                    comboPrice: salePrice,
                    savedAmount,
                    savedPercent,
                    hasCogsData,
                    costTotal: hasCogsData ? costTotal : null,
                    preTaxRevenue,
                    grossProfit,
                    grossMarginPct,
                    componentAvailability,
                    inactiveItems,
                    outOfStockItems,
                    isNegativeSavings,
                    isBelowCost,
                    isLowMargin
                };
            });

            // Thống kê tổng quan (trước khi lọc)
            const stats = {
                totalCount: calculatedCombos.length,
                activeCount: calculatedCombos.filter(c => c.isActive !== false).length,
                inactiveCount: calculatedCombos.filter(c => c.isActive === false).length,
                featuredCount: calculatedCombos.filter(c => Boolean(c.isFeatured)).length
            };

            // Lọc dữ liệu
            let filtered = calculatedCombos.filter(combo => {
                if (filters.search) {
                    const s = filters.search.toLowerCase().trim();
                    const nameVi = (combo.name || '').toLowerCase();
                    const nameEn = (combo.nameEn || '').toLowerCase();
                    const code = (combo.code || combo.id || '').toLowerCase();
                    if (!nameVi.includes(s) && !nameEn.includes(s) && !code.includes(s)) return false;
                }
                if (filters.group && filters.group !== 'all') {
                    if (!Array.isArray(combo.groups) || !combo.groups.includes(filters.group)) return false;
                }
                if (filters.status && filters.status !== 'all') {
                    if (filters.status === 'active' && combo.isActive === false) return false;
                    if (filters.status === 'inactive' && combo.isActive !== false) return false;
                }
                return true;
            });

            // Sắp xếp
            if (filters.sort) {
                switch (filters.sort) {
                    case 'name_asc':
                        filtered.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'vi'));
                        break;
                    case 'name_desc':
                        filtered.sort((a, b) => (b.name || '').localeCompare(a.name || '', 'vi'));
                        break;
                    case 'price_asc':
                        filtered.sort((a, b) => (a.comboPrice || 0) - (b.comboPrice || 0));
                        break;
                    case 'price_desc':
                        filtered.sort((a, b) => (b.comboPrice || 0) - (a.comboPrice || 0));
                        break;
                    case 'saved_desc':
                        filtered.sort((a, b) => (b.savedAmount || 0) - (a.savedAmount || 0));
                        break;
                    case 'margin_desc':
                        filtered.sort((a, b) => (b.grossMarginPct || 0) - (a.grossMarginPct || 0));
                        break;
                    default:
                        break;
                }
            }

            // Phân trang
            const total = filtered.length;
            const page = Math.max(1, Number(filters.page) || 1);
            const limit = Math.max(1, Number(filters.limit) || 10);
            const totalPages = Math.ceil(total / limit) || 1;
            const startIndex = (page - 1) * limit;
            const paginated = filtered.slice(startIndex, startIndex + limit);

            return {
                combos: paginated,
                allFiltered: filtered,
                total,
                page,
                limit,
                totalPages,
                stats
            };
        },

        getComboById: async function (id) {
            await simulateNetworkDelay(100);
            const res = await this.getCombos({ limit: 9999 });
            const combo = res.allFiltered.find(c => c.id === id || c.code === id);
            return combo || null;
        },

        saveCombo: async function (comboData) {
            await simulateNetworkDelay(200);
            if (!comboData.name || !comboData.code) {
                throw new Error('Vui lòng điền đầy đủ tên và mã combo.');
            }
            if (!comboData.comboPrice || Number(comboData.comboPrice) <= 0) {
                throw new Error('Giá bán combo phải lớn hơn 0.');
            }
            if (!Array.isArray(comboData.items) || comboData.items.length < 2) {
                throw new Error('Combo phải có tối thiểu 2 món thành phần.');
            }
            if (!Array.isArray(comboData.groups) || comboData.groups.length === 0) {
                throw new Error('Vui lòng chọn ít nhất 1 nhóm nhu cầu cho combo.');
            }

            let combos = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMBOS) || '[]');
            const isEdit = Boolean(comboData.id);
            let targetId = comboData.id || ('combo-' + Date.now());
            const index = combos.findIndex(c => c.id === targetId || (comboData.code && c.code === comboData.code));

            const record = {
                id: targetId,
                code: comboData.code,
                name: comboData.name,
                nameEn: comboData.nameEn || comboData.name,
                badge: comboData.badge || (comboData.groups.includes('khong-them-duong') ? 'Không thêm đường' : 'Combo Rêve'),
                desc: comboData.desc || '',
                descEn: comboData.descEn || '',
                image: comboData.image || '/assets/images/products/ca-phe/phin-den-da.png',
                subImage: comboData.subImage || '',
                groups: comboData.groups,
                isFeatured: Boolean(comboData.isFeatured),
                isActive: comboData.isActive !== false,
                items: comboData.items,
                comboPrice: Number(comboData.comboPrice),
                regularTotal: Number(comboData.regularTotal) || Number(comboData.comboPrice),
                savedAmount: Math.max(0, (Number(comboData.regularTotal) || 0) - Number(comboData.comboPrice)),
                updatedAt: new Date().toISOString()
            };

            if (index > -1) {
                record.id = combos[index].id;
                combos[index] = record;
                this.logActivity({
                    actionType: 'UPDATE_COMBO',
                    actionDesc: `Cập nhật thông tin gói combo "${record.name}" (Mã: ${record.code})`,
                    targetType: 'COMBO',
                    targetId: record.id,
                    targetName: record.name,
                    result: 'SUCCESS'
                });
            } else {
                record.createdAt = new Date().toISOString();
                combos.unshift(record);
                this.logActivity({
                    actionType: 'CREATE_COMBO',
                    actionDesc: `Tạo mới gói combo "${record.name}" (Mã: ${record.code})`,
                    targetType: 'COMBO',
                    targetId: record.id,
                    targetName: record.name,
                    result: 'SUCCESS'
                });
            }

            safeSetStorage(STORAGE_KEYS.COMBOS, combos);

            if (typeof saveStoredCombos === 'function') {
                saveStoredCombos(combos);
            }
            if (typeof window !== 'undefined') {
                window.COMBOS_CONFIG = combos;
            }

            return record;
        },

        toggleComboStatus: async function (id, newStatus = null) {
            await simulateNetworkDelay(150);
            let combos = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMBOS) || '[]');
            const index = combos.findIndex(c => c.id === id || c.code === id);
            if (index === -1) throw new Error('Không tìm thấy combo.');

            const c = combos[index];
            const oldStatus = c.isActive !== false ? 'ACTIVE' : 'INACTIVE';
            if (newStatus) {
                c.isActive = (newStatus === 'ACTIVE');
            } else {
                c.isActive = (c.isActive === false);
            }
            const currentStatus = c.isActive ? 'ACTIVE' : 'INACTIVE';
            c.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEYS.COMBOS, combos);

            if (typeof saveStoredCombos === 'function') {
                saveStoredCombos(combos);
            }
            if (typeof window !== 'undefined') {
                window.COMBOS_CONFIG = combos;
            }

            this.logActivity({
                actionType: 'TOGGLE_COMBO_STATUS',
                actionDesc: `Đổi trạng thái combo "${c.name}": ${oldStatus} ➔ ${currentStatus}`,
                targetType: 'COMBO',
                targetId: c.id,
                targetName: c.name,
                result: 'SUCCESS',
                metadata: { oldStatus, newStatus: currentStatus }
            });

            return c;
        },

        deleteCombo: async function (id) {
            await simulateNetworkDelay(200);
            const check = await this.checkDeleteEligibility('COMBO', id);
            if (!check.target) {
                throw new Error('Không tìm thấy combo cần xóa.');
            }
            if (!check.canDelete) {
                const resStatus = check.deniedReasonCode === 'PERMISSION_DENIED' ? 'DENIED_PERMISSION' : 'BLOCKED';
                this.recordDeleteAudit({
                    entityType: 'COMBO',
                    target: check.target,
                    result: resStatus,
                    reasons: check.reasons
                });
                throw new Error(check.reasons.map(r => r.detail).join(' '));
            }

            let combos = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMBOS) || '[]');
            const index = combos.findIndex(c => c.id === id || c.code === id);
            if (index === -1) throw new Error('Không tìm thấy combo cần xóa.');

            const deleted = combos.splice(index, 1)[0];
            safeSetStorage(STORAGE_KEYS.COMBOS, combos);

            if (typeof saveStoredCombos === 'function') {
                saveStoredCombos(combos);
            }
            if (typeof window !== 'undefined') {
                window.COMBOS_CONFIG = combos;
            }

            this.logActivity({
                actionType: 'DELETE_COMBO',
                actionDesc: `Xóa vĩnh viễn gói combo "${deleted.name}" (Mã: ${deleted.code || deleted.id})`,
                targetType: 'COMBO',
                targetId: deleted.id,
                targetName: deleted.name,
                result: 'SUCCESS'
            });

            return deleted;
        },

        exportCombosExcel: async function (combosList, filterInfo = {}) {
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            let list = combosList;
            if (!list || !Array.isArray(list)) {
                const res = await this.getCombos({ limit: 9999 });
                list = res.allFiltered || res.combos || [];
            }

            const groupNames = {
                'bua-sang': 'Bữa sáng',
                'tra-chieu': 'Trà chiều',
                'doi-ban': 'Đôi bạn',
                'gia-dinh': 'Gia đình',
                'nang-dong': 'Năng động',
                'tiet-kiem': 'Tiết kiệm',
                'khong-them-duong': 'Không thêm đường',
                'eat-clean': 'Eat Clean',
                'matcha-lovers': 'Matcha Lovers'
            };

            const workbook = new ExcelJS.Workbook();
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên', role: 'SUPER_ADMIN' };
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = currentAdmin.fullName || 'Quản trị viên';
            workbook.created = new Date();
            workbook.modified = new Date();

            const sheet = workbook.addWorksheet('Danh Sách Combo', {
                views: [{ state: 'frozen', xSplit: 3, ySplit: 4, showGridLines: true }]
            });

            // 1. Tiêu đề báo cáo
            sheet.mergeCells('A1:P1');
            const titleCell = sheet.getCell('A1');
            titleCell.value = 'DANH SÁCH COMBO – RÊVE CAFÉ & TEA';
            titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF701C20' } };
            sheet.getRow(1).height = 36;

            // 2. Dòng thông tin phụ
            sheet.mergeCells('A2:P2');
            const subTitleCell = sheet.getCell('A2');
            const now = new Date();
            const exportTimeVN = now.toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit'
            });
            const filterParts = [];
            if (filterInfo.search) filterParts.push(`Từ khóa: "${filterInfo.search}"`);
            if (filterInfo.group && filterInfo.group !== 'all') filterParts.push(`Nhóm: ${groupNames[filterInfo.group] || filterInfo.group}`);
            if (filterInfo.status && filterInfo.status !== 'all') filterParts.push(`Trạng thái: ${filterInfo.status === 'active' ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}`);
            const filterStr = filterParts.length > 0 ? ` | Điều kiện: ${filterParts.join(', ')}` : ' | Điều kiện: Tất cả';

            subTitleCell.value = `Người xuất: Quản trị viên cấp cao | Thời gian xuất: ${exportTimeVN} | Tổng số chi nhánh: ${list.length}${filterStr}`;
            subTitleCell.font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF555555' } };
            subTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            sheet.getRow(2).height = 20;

            // Dòng trống
            sheet.getRow(3).height = 6;

            // 3. Header bảng (16 cột chuẩn FE-05C.1 Section 4.1)
            const headers = [
                { header: 'STT', key: 'stt', width: 6 },
                { header: 'Mã Combo', key: 'code', width: 16 },
                { header: 'Tên Combo', key: 'name', width: 28 },
                { header: 'Nhóm Nhu Cầu', key: 'groups', width: 24 },
                { header: 'Món Thành Phần', key: 'items', width: 36 },
                { header: 'Tổng Giá Bán Lẻ (VNĐ)', key: 'regularTotal', width: 18 },
                { header: 'Giá Bán Combo (VNĐ)', key: 'comboPrice', width: 18 },
                { header: 'Mức Tiết Kiệm (VNĐ)', key: 'savedAmount', width: 17 },
                { header: 'Tỷ Lệ Tiết Kiệm', key: 'savedPercent', width: 15 },
                { header: 'Giá Vốn Dự Kiến (VNĐ)', key: 'costTotal', width: 18 },
                { header: 'Doanh Thu Chưa VAT (VNĐ)', key: 'preTaxRevenue', width: 22 },
                { header: 'Lợi Nhuận Gộp (VNĐ)', key: 'grossProfit', width: 18 },
                { header: 'Biên Lợi Nhuận Gộp', key: 'grossMarginPct', width: 18 },
                { header: 'Trạng Thái Kinh Doanh', key: 'statusText', width: 18 },
                { header: 'Combo Nổi Bật', key: 'featuredText', width: 14 },
                { header: 'Tình Trạng Khả Dụng', key: 'availText', width: 18 }
            ];

            const headerRow = sheet.getRow(4);
            headerRow.height = 26;
            headers.forEach((h, idx) => {
                const cell = headerRow.getCell(idx + 1);
                cell.value = h.header;
                cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B262B' } };
                cell.border = {
                    top: { style: 'thin', color: { argb: 'FF701C20' } },
                    bottom: { style: 'medium', color: { argb: 'FF701C20' } },
                    left: { style: 'thin', color: { argb: 'FF701C20' } },
                    right: { style: 'thin', color: { argb: 'FF701C20' } }
                };
                sheet.getColumn(idx + 1).width = h.width;
            });

            // 4. Data rows
            list.forEach((c, idx) => {
                const cleanGroups = (c.groups || []).filter(g => g !== 'featured').map(g => groupNames[g] || g);
                const groupsStr = cleanGroups.join(', ');
                const itemsStr = (c.items || []).map(i => {
                    const sz = i.size && i.size !== 'standard' ? ` (${i.size})` : '';
                    return `${i.productName || i.name}${sz} x${i.quantity || 1}`;
                }).join('; ');

                const rowIdx = idx + 5;
                const r = sheet.getRow(rowIdx);
                r.height = Math.max(22, Math.ceil((itemsStr.length / 32)) * 16);

                const statusStr = c.isActive !== false ? 'Đang kinh doanh' : 'Ngừng kinh doanh';
                const featuredStr = c.isFeatured ? 'Có' : 'Không';
                const availStr = c.componentAvailability === 'AVAILABLE' ? 'Khả dụng' : (c.componentAvailability === 'OUT_OF_STOCK' ? 'Hết món thành phần' : 'Có món tạm ngưng');

                // 1. STT
                r.getCell(1).value = idx + 1;
                r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };

                // 2. Mã Combo
                r.getCell(2).value = c.code || c.id || '';
                r.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
                r.getCell(2).font = { name: 'Arial', size: 9.5, bold: true };

                // 3. Tên Combo
                r.getCell(3).value = c.name || '';
                r.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
                r.getCell(3).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF701C20' } };

                // 4. Nhóm Nhu Cầu
                r.getCell(4).value = groupsStr || '—';
                r.getCell(4).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                r.getCell(4).font = { name: 'Arial', size: 9 };

                // 5. Món Thành Phần
                r.getCell(5).value = itemsStr || '—';
                r.getCell(5).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                r.getCell(5).font = { name: 'Arial', size: 9 };

                // 6. Tổng Giá Bán Lẻ
                r.getCell(6).value = Number(c.regularTotal) || 0;
                r.getCell(6).numFmt = '#,##0 "đ"';
                r.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' };

                // 7. Giá Bán Combo
                r.getCell(7).value = Number(c.comboPrice) || 0;
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(7).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF8C292E' } };
                r.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' };

                // 8. Mức Tiết Kiệm
                r.getCell(8).value = Number(c.savedAmount) || 0;
                r.getCell(8).numFmt = '#,##0 "đ"';
                r.getCell(8).font = { name: 'Arial', size: 9.5, color: { argb: 'FF2E7D32' } };
                r.getCell(8).alignment = { vertical: 'middle', horizontal: 'right' };

                // 9. Tỷ Lệ Tiết Kiệm
                r.getCell(9).value = (Number(c.savedPercent) || 0) / 100;
                r.getCell(9).numFmt = '0.0%';
                r.getCell(9).font = { name: 'Arial', size: 9.5, color: { argb: 'FF2E7D32' } };
                r.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };

                // 10. Giá Vốn Dự Kiến
                if (c.hasCogsData && c.costTotal) {
                    r.getCell(10).value = Number(c.costTotal) || 0;
                    r.getCell(10).numFmt = '#,##0 "đ"';
                } else {
                    r.getCell(10).value = '—';
                }
                r.getCell(10).alignment = { vertical: 'middle', horizontal: 'right' };

                // 11. Doanh Thu Chưa VAT
                r.getCell(11).value = Number(c.preTaxRevenue) || 0;
                r.getCell(11).numFmt = '#,##0 "đ"';
                r.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' };

                // 12. Lợi Nhuận Gộp
                if (c.hasCogsData && c.grossProfit !== null && c.grossProfit !== undefined) {
                    r.getCell(12).value = Number(c.grossProfit) || 0;
                    r.getCell(12).numFmt = '#,##0 "đ"';
                    r.getCell(12).font = { name: 'Arial', size: 9.5, color: c.grossProfit < 0 ? { argb: 'FFC62828' } : { argb: 'FF7B1FA2' } };
                } else {
                    r.getCell(12).value = '—';
                }
                r.getCell(12).alignment = { vertical: 'middle', horizontal: 'right' };

                // 13. Biên Lợi Nhuận Gộp
                if (c.hasCogsData && c.grossMarginPct !== null && c.grossMarginPct !== undefined) {
                    r.getCell(13).value = (Number(c.grossMarginPct) || 0) / 100;
                    r.getCell(13).numFmt = '0.0%';
                    r.getCell(13).font = { name: 'Arial', size: 9.5, bold: true };
                } else {
                    r.getCell(13).value = '—';
                }
                r.getCell(13).alignment = { vertical: 'middle', horizontal: 'right' };

                // 14. Trạng Thái Kinh Doanh
                r.getCell(14).value = statusStr;
                r.getCell(14).alignment = { vertical: 'middle', horizontal: 'center' };
                r.getCell(14).font = { name: 'Arial', size: 9.5, color: c.isActive !== false ? { argb: 'FF2E7D32' } : { argb: 'FFC62828' } };

                // 15. Combo Nổi Bật
                r.getCell(15).value = featuredStr;
                r.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' };
                if (c.isFeatured) r.getCell(15).font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFE65100' } };

                // 16. Tình Trạng Khả Dụng
                r.getCell(16).value = availStr;
                r.getCell(16).alignment = { vertical: 'middle', horizontal: 'center' };

                // Viền cho từng ô
                for (let col = 1; col <= 16; col++) {
                    const cell = r.getCell(col);
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        bottom: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        left: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        right: { style: 'thin', color: { argb: 'FFE6DCD2' } }
                    };
                    if (idx % 2 === 1 && !cell.fill) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFAF6' } };
                    }
                }
            });

            // AutoFilter
            sheet.autoFilter = {
                from: { row: 4, column: 1 },
                to: { row: 4 + list.length, column: 16 }
            };

            // Format date for filename: YYYY-MM-DD_HHmm
            const pad = (n) => String(n).padStart(2, '0');
            const fileStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
            const fileName = `REVE_Danh_Sach_Combo_${fileStamp}.xlsx`;

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
            return true;
        },

        // 4.3. XUẤT EXCEL DANH SÁCH SẢN PHẨM (FE-05B - 2 Sheet chuẩn ExcelJS)
        exportProductsToExcel: async function (products, filterInfo = {}) {
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = 'Quản trị viên cấp cao';
            workbook.created = new Date();
            workbook.modified = new Date();

            // SHEET 1: Danh Sách Sản Phẩm
            const sheet = workbook.addWorksheet('Danh Sách Sản Phẩm', {
                views: [{ state: 'frozen', xSplit: 3, ySplit: 4, showGridLines: true }]
            });

            // Tiêu đề báo cáo
            sheet.mergeCells('A1:I1');
            const titleCell = sheet.getCell('A1');
            titleCell.value = 'DANH SÁCH SẢN PHẨM RÊVE CAFÉ & TEA';
            titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF701C20' } };
            sheet.getRow(1).height = 36;

            // Dòng thông tin phụ
            sheet.mergeCells('A2:I2');
            const subTitleCell = sheet.getCell('A2');
            const now = new Date();
            const exportTimeVN = now.toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit'
            });
            subTitleCell.value = `Thời điểm xuất: ${exportTimeVN} (Giờ Việt Nam) | Tổng số: ${products.length} sản phẩm`;
            subTitleCell.font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF555555' } };
            subTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            sheet.getRow(2).height = 20;

            // Dòng trống
            sheet.getRow(3).height = 6;

            // Header bảng sản phẩm (9 cột)
            const headers = [
                { header: 'Mã SKU', key: 'sku', width: 16 },
                { header: 'Tên Sản Phẩm', key: 'name', width: 34 },
                { header: 'Danh Mục', key: 'categoryName', width: 20 },
                { header: 'Giá Bán (VND)', key: 'basePrice', width: 17 },
                { header: 'Giá Vốn (VND)', key: 'costPrice', width: 17 },
                { header: 'Lợi Nhuận Gộp (VND)', key: 'grossProfit', width: 20 },
                { header: 'Biên Lợi Nhuận', key: 'grossMargin', width: 16 },
                { header: 'Tồn Kho Khả Dụng', key: 'stockQuantity', width: 18 },
                { header: 'Trạng Thái', key: 'statusText', width: 16 }
            ];

            const headerRow = sheet.getRow(4);
            headerRow.height = 26;
            headers.forEach((h, idx) => {
                const cell = headerRow.getCell(idx + 1);
                cell.value = h.header;
                cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B262B' } };
                cell.border = {
                    top: { style: 'thin', color: { argb: 'FF701C20' } },
                    bottom: { style: 'medium', color: { argb: 'FF701C20' } },
                    left: { style: 'thin', color: { argb: 'FF701C20' } },
                    right: { style: 'thin', color: { argb: 'FF701C20' } }
                };
                sheet.getColumn(idx + 1).width = h.width;
            });

            // Đổ dữ liệu các dòng
            const STATUS_TEXT_MAP = {
                'ACTIVE': 'Đang bán',
                'OUT_OF_STOCK': 'Tạm hết hàng',
                'INACTIVE': 'Ngừng bán',
                'DRAFT': 'Bản nháp'
            };

            products.forEach((p, index) => {
                const rowNum = 5 + index;
                const r = sheet.getRow(rowNum);
                r.height = 22;

                const basePrice = Number(p.basePrice) || 0;
                const costPrice = Number(p.costPrice) || 0;
                const grossProfit = Number(p.grossProfit !== undefined ? p.grossProfit : (basePrice - costPrice));
                const grossMarginDec = basePrice > 0 ? (grossProfit / basePrice) : 0;
                const stockQty = Number(p.stockQuantity) || 0;
                const statusText = STATUS_TEXT_MAP[p.status] || p.status || 'Đang bán';

                // Gán giá trị chuẩn từng ô
                const cSku = r.getCell(1);
                cSku.value = String(p.sku || `REV-PRD-${String(p.id).padStart(3, '0')}`);
                cSku.numFmt = '@';
                cSku.alignment = { vertical: 'middle', horizontal: 'center' };

                const cName = r.getCell(2);
                cName.value = p.name || '';
                cName.alignment = { vertical: 'middle', horizontal: 'left' };

                const cCat = r.getCell(3);
                cCat.value = p.categoryName || getCategoryName(p.category) || p.category || '';
                cCat.alignment = { vertical: 'middle', horizontal: 'center' };

                const cPrice = r.getCell(4);
                cPrice.value = basePrice;
                cPrice.numFmt = '#,##0 "đ"';
                cPrice.alignment = { vertical: 'middle', horizontal: 'right' };

                const cCost = r.getCell(5);
                cCost.value = costPrice;
                cCost.numFmt = '#,##0 "đ"';
                cCost.alignment = { vertical: 'middle', horizontal: 'right' };

                const cProfit = r.getCell(6);
                cProfit.value = grossProfit;
                cProfit.numFmt = '#,##0 "đ"';
                cProfit.alignment = { vertical: 'middle', horizontal: 'right' };

                const cMargin = r.getCell(7);
                cMargin.value = grossMarginDec;
                cMargin.numFmt = '0.0%';
                cMargin.alignment = { vertical: 'middle', horizontal: 'right' };

                // Tô màu cảnh báo nếu biên lợi nhuận thấp hơn 30%
                if (grossMarginDec < 0.3) {
                    cMargin.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFC62828' } };
                    cMargin.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEBEE' } };
                }

                const cStock = r.getCell(8);
                cStock.value = stockQty;
                cStock.numFmt = '#,##0';
                cStock.alignment = { vertical: 'middle', horizontal: 'center' };

                const cStatus = r.getCell(9);
                cStatus.value = statusText;
                cStatus.alignment = { vertical: 'middle', horizontal: 'center' };

                // Màu viền và sọc xen kẽ
                const isEven = index % 2 === 1;
                for (let col = 1; col <= 9; col++) {
                    const c = r.getCell(col);
                    if (!c.font) c.font = { name: 'Arial', size: 9.5 };
                    if (!c.fill) {
                        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isEven ? 'FFF9F6F0' : 'FFFFFFFF' } };
                    }
                    c.border = {
                        top: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        bottom: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        left: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        right: { style: 'thin', color: { argb: 'FFE8DDCF' } }
                    };
                }
            });

            // Bật bộ lọc AutoFilter
            sheet.autoFilter = {
                from: { row: 4, column: 1 },
                to: { row: 4 + products.length, column: 9 }
            };

            // SHEET 2: Thông Tin Xuất Dữ Liệu
            const metaSheet = workbook.addWorksheet('Thông tin xuất dữ liệu');
            metaSheet.columns = [
                { header: 'Thông tin hệ thống', key: 'key', width: 28 },
                { header: 'Giá trị ghi nhận', key: 'value', width: 55 }
            ];

            const metaHeader = metaSheet.getRow(1);
            metaHeader.height = 24;
            metaHeader.getCell(1).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            metaHeader.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF701C20' } };
            metaHeader.getCell(2).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
            metaHeader.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF701C20' } };

            const currentAdmin = this.getCurrentAdmin ? this.getCurrentAdmin() : null;
            const adminFullName = currentAdmin?.fullName || 'Quản Trị Viên';
            const adminUsername = currentAdmin?.username || 'admin';
            const adminRoleVN = formatRoleName(currentAdmin?.role || 'SUPER_ADMIN');

            const metaEntries = [
                { key: 'Tên báo cáo', value: 'Danh Sách Sản Phẩm Rêve Café & Tea' },
                { key: 'Họ tên người thực hiện', value: adminFullName },
                { key: 'Tên tài khoản', value: adminUsername },
                { key: 'Vai trò quản trị', value: adminRoleVN },
                { key: 'Thời điểm xuất', value: exportTimeVN },
                { key: 'Múi giờ áp dụng', value: 'Asia/Ho_Chi_Minh (UTC+7)' },
                { key: 'Tổng số sản phẩm xuất', value: `${products.length} sản phẩm` },
                { key: 'Bộ lọc danh mục', value: filterInfo.categoryName || filterInfo.category || 'Tất cả' },
                { key: 'Bộ lọc trạng thái', value: filterInfo.statusName || filterInfo.status || 'Tất cả' },
                { key: 'Từ khóa tìm kiếm', value: filterInfo.search ? `"${filterInfo.search}"` : '(Không có)' }
            ];

            metaEntries.forEach((entry, idx) => {
                const r = metaSheet.addRow(entry);
                r.height = 22;
                const cKey = r.getCell(1);
                const cVal = r.getCell(2);

                cKey.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF2B1D19' } };
                cKey.alignment = { vertical: 'middle', horizontal: 'left' };
                cVal.font = { name: 'Arial', size: 10, color: { argb: 'FF2B1D19' } };
                cVal.alignment = { vertical: 'middle', horizontal: 'left' };

                const bgArgb = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFAF7F2';
                cKey.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
                cVal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };

                [cKey, cVal].forEach(c => {
                    c.border = {
                        top: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        bottom: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        left: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        right: { style: 'thin', color: { argb: 'FFE8DDCF' } }
                    };
                });
            });

            metaSheet.views = [{ showGridLines: true }];

            // Tên file: REVE_SanPham_YYYYMMDD_HHmm.xlsx
            const pad = n => String(n).padStart(2, '0');
            const vnDateObj = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
            const fileName = `REVE_SanPham_${vnDateObj.getFullYear()}${pad(vnDateObj.getMonth() + 1)}${pad(vnDateObj.getDate())}_${pad(vnDateObj.getHours())}${pad(vnDateObj.getMinutes())}.xlsx`;

            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof document !== 'undefined' && document && document.createElement && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', fileName);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            this.logActivity({
                actionType: 'TRIGGER_EXPORT_EXCEL_PRODUCTS',
                actionDesc: `Kích hoạt tải file Excel "${fileName}" (${products.length} sản phẩm)`,
                targetType: 'REPORT',
                result: 'TRIGGERED_DOWNLOAD',
                metadata: { fileName, recordCount: products.length, filterInfo }
            });

            return { buffer, fileName };
        },

        
        // ========================================================
        // 4.4. DỊCH VỤ QUẢN LÝ CHI NHÁNH & ĐIỂM BÁN (FE-05I)
        // ========================================================
        getAdministrativeData: function () {
            return JSON.parse(JSON.stringify(ADMINISTRATIVE_DATA));
        },

        getEligibleManagers: function () {
            return JSON.parse(JSON.stringify(ELIGIBLE_MANAGERS));
        },

        getBranches: async function (filters = {}) {
            await simulateNetworkDelay(50);
            let raw = localStorage.getItem(STORAGE_KEYS.BRANCHES);
            let allBranches = [];
            try {
                allBranches = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
            } catch (e) {
                allBranches = JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
            }

            // Đồng bộ dữ liệu đối soát FE-05I.1 cho 6 chi nhánh cốt lõi nếu localStorage còn bản ghi cũ
            let hasSync = false;
            DEFAULT_BRANCHES.forEach(defB => {
                const idx = allBranches.findIndex(b => b.id === defB.id);
                if (idx !== -1) {
                    if (!allBranches[idx].businessSim || !allBranches[idx].businessSim.this_month || !allBranches[idx].salesChannels || allBranches[idx].managerName !== defB.managerName) {
                        allBranches[idx] = Object.assign({}, defB, { status: allBranches[idx].status || defB.status });
                        hasSync = true;
                    }
                }
            });
            if (hasSync) {
                try { localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(allBranches)); } catch (err) {}
            }

            let filtered = [...allBranches];

            // 1. Tìm kiếm từ khóa (tên, mã, địa chỉ, khu vực)
            if (filters.search && filters.search.trim()) {
                const q = filters.search.trim().toLowerCase();
                filtered = filtered.filter(b =>
                    (b.name && b.name.toLowerCase().includes(q)) ||
                    (b.code && b.code.toLowerCase().includes(q)) ||
                    (b.refCode && b.refCode.toLowerCase().includes(q)) ||
                    (b.address && b.address.toLowerCase().includes(q)) ||
                    (b.zone && b.zone.toLowerCase().includes(q))
                );
            }

            // 2. Lọc theo thị trường (all, HCM, HN, DN)
            if (filters.market && filters.market !== 'all') {
                filtered = filtered.filter(b => b.marketId === filters.market);
            }

            // 3. Lọc theo trạng thái (all, ACTIVE, INACTIVE)
            if (filters.status && filters.status !== 'all') {
                filtered = filtered.filter(b => b.status === filters.status);
            }

            // Sắp xếp mặc định: ID tăng dần
            filtered.sort((a, b) => Number(a.id) - Number(b.id));

            // KPIs tính trên toàn bộ dữ liệu hiện tại (không phụ thuộc bộ lọc)
            const kpis = {
                totalBranches: allBranches.length,
                activeBranches: allBranches.filter(b => b.status === 'ACTIVE').length,
                totalMarkets: new Set(allBranches.map(b => b.marketId)).size,
                totalStoreStaff: allBranches.reduce((sum, b) => sum + (Number(b.staffCount) || 0), 0)
            };

            const total = filtered.length;
            const page = Math.max(1, parseInt(filters.page, 10) || 1);
            const limit = Math.max(1, parseInt(filters.limit, 10) || 10);
            const totalPages = Math.ceil(total / limit) || 1;
            const start = (page - 1) * limit;
            const pagedBranches = filtered.slice(start, start + limit);

            return {
                branches: pagedBranches,
                allFiltered: filtered,
                total,
                page,
                totalPages,
                limit,
                kpis
            };
        },

        getBranchesSync: function () {
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.BRANCHES);
                let list = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
                DEFAULT_BRANCHES.forEach(defB => {
                    const idx = list.findIndex(b => b.id === defB.id);
                    if (idx !== -1 && (!list[idx].businessSim || !list[idx].businessSim.this_month || list[idx].managerName !== defB.managerName)) {
                        list[idx] = Object.assign({}, defB, { status: list[idx].status || defB.status });
                    }
                });
                return list;
            } catch (e) {
                return JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
            }
        },

        getBranchById: async function (id) {
            const branches = this.getBranchesSync();
            const branch = branches.find(b => String(b.id) === String(id) || String(b.code).toUpperCase() === String(id).toUpperCase());
            return branch || null;
        },

        saveBranch: async function (branchData) {
            if (!branchData || typeof branchData !== 'object') {
                throw new Error('Dữ liệu chi nhánh không hợp lệ.');
            }

            const raw = localStorage.getItem(STORAGE_KEYS.BRANCHES);
            let branches = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_BRANCHES));

            const isEdit = Boolean(branchData.id);
            const cleanCode = (branchData.code || '').trim().toUpperCase();
            const cleanName = (branchData.name || '').trim();
            const cleanMarketId = (branchData.marketId || 'HCM').trim().toUpperCase();
            const cleanAddress = (branchData.address || '').trim();

            if (!cleanCode) throw new Error('Vui lòng nhập mã chi nhánh.');
            if (!cleanName) throw new Error('Vui lòng nhập tên chi nhánh.');
            if (!cleanAddress) throw new Error('Vui lòng nhập địa chỉ chi nhánh.');
            if (!branchData.openedAt) throw new Error('Vui lòng chọn ngày khai trương.');

            // Kiểm tra trùng mã
            const dup = branches.find(b =>
                b.code.toUpperCase() === cleanCode &&
                (!isEdit || String(b.id) !== String(branchData.id))
            );
            if (dup) {
                throw new Error(`Mã chi nhánh "${cleanCode}" đã tồn tại trên hệ thống (${dup.name}). Vui lòng chọn mã khác.`);
            }

            const marketMap = {
                'HCM': 'TP. Hồ Chí Minh',
                'HN': 'Hà Nội',
                'DN': 'Đà Nẵng'
            };

            let savedBranch;

            if (isEdit) {
                const idx = branches.findIndex(b => String(b.id) === String(branchData.id));
                if (idx === -1) throw new Error(`Không tìm thấy chi nhánh ID "${branchData.id}".`);

                const existing = branches[idx];
                // Bảo vệ mã chi nhánh gốc
                const finalCode = (existing.isProtected) ? existing.code : cleanCode;

                savedBranch = Object.assign({}, existing, {
                    code: finalCode,
                    refCode: existing.refCode || `REV-${finalCode}`,
                    name: cleanName,
                    marketId: cleanMarketId,
                    marketName: marketMap[cleanMarketId] || cleanMarketId,
                    zone: (branchData.zone || '').trim() || (cleanMarketId === 'HCM' ? 'Thủ Đức' : 'Khu vực khác'),
                    address: cleanAddress,
                    historicalAddress: branchData.historicalAddress || existing.historicalAddress || cleanAddress,
                    phone: (branchData.phone || '').trim() || existing.phone || '—',
                    email: (branchData.email || '').trim() || existing.email || '—',
                    openedAt: branchData.openedAt || existing.openedAt,
                    openTime: branchData.openTime || existing.openTime || '07:00',
                    closeTime: branchData.closeTime || existing.closeTime || '22:30',
                    area: Number(branchData.area) || existing.area || 0,
                    capacity: Number(branchData.capacity) || existing.capacity || 0,
                    staffCount: Number(branchData.staffCount) || existing.staffCount || 0,
                    managerName: (branchData.managerName || '').trim() || existing.managerName || '—',
                    managerId: branchData.managerId || existing.managerId || '—',
                    monthlyRent: Number(branchData.monthlyRent) || existing.monthlyRent || 0,
                    status: branchData.status || existing.status || 'ACTIVE',
                    note: (branchData.note || '').trim() || existing.note || '',
                    updatedAt: new Date().toISOString()
                });

                branches[idx] = savedBranch;
            } else {
                // Thêm chi nhánh mới
                const maxId = branches.reduce((max, b) => Math.max(max, Number(b.id) || 0), 0);
                const newId = maxId + 1;

                savedBranch = {
                    id: newId,
                    code: cleanCode,
                    refCode: `REV-${cleanCode}`,
                    name: cleanName,
                    marketId: cleanMarketId,
                    marketName: marketMap[cleanMarketId] || cleanMarketId,
                    zone: (branchData.zone || '').trim() || 'Khu vực mới',
                    address: cleanAddress,
                    historicalAddress: branchData.historicalAddress || cleanAddress,
                    wardCode: branchData.wardCode || 'OTHER',
                    provinceCode: cleanMarketId === 'HN' ? '01' : (cleanMarketId === 'DN' ? '48' : '79'),
                    phone: (branchData.phone || '').trim() || '—',
                    email: (branchData.email || '').trim() || '—',
                    openedAt: branchData.openedAt,
                    openTime: branchData.openTime || '07:00',
                    closeTime: branchData.closeTime || '22:30',
                    area: Number(branchData.area) || 150,
                    capacity: Number(branchData.capacity) || 60,
                    staffCount: Number(branchData.staffCount) || 0,
                    managerName: (branchData.managerName || '').trim() || '—',
                    managerId: branchData.managerId || '—',
                    monthlyRent: Number(branchData.monthlyRent) || 0,
                    coordinates: branchData.coordinates || { lat: 10.778, lng: 106.702 },
                    channels: ['Dine-in (Tại chỗ)', 'Takeaway (Mang đi)', 'Delivery (Giao hàng)'],
                    deliveryZones: [
                        { zone: 'Zone 1 (0-3km)', fee: 15000, freeThreshold: 150000, time: '15-25 phút' },
                        { zone: 'Zone 2 (3-5km)', fee: 25000, freeThreshold: 250000, time: '25-40 phút' }
                    ],
                    status: branchData.status || 'ACTIVE',
                    isProtected: false, // Chi nhánh thử nghiệm được phép xóa nếu đủ điều kiện
                    note: (branchData.note || '').trim(),
                    createdAt: new Date().toISOString()
                };

                branches.push(savedBranch);
            }

            localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));

            this.logActivity({
                action: isEdit ? 'UPDATE_BRANCH' : 'CREATE_BRANCH',
                detail: `${isEdit ? 'Cập nhật' : 'Thêm mới'} chi nhánh: ${savedBranch.name} (${savedBranch.code})`,
                entityType: 'BRANCH',
                entityId: savedBranch.id
            });

            return { success: true, branch: savedBranch };
        },

        toggleBranchStatus: async function (id, newStatus = null) {
            const raw = localStorage.getItem(STORAGE_KEYS.BRANCHES);
            let branches = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
            const branch = branches.find(b => String(b.id) === String(id) || String(b.code).toUpperCase() === String(id).toUpperCase());
            if (!branch) {
                throw new Error(`Không tìm thấy chi nhánh với ID "${id}".`);
            }

            const targetStatus = newStatus || (branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
            branch.status = targetStatus;
            branch.updatedAt = new Date().toISOString();

            localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));

            this.logActivity({
                action: 'TOGGLE_BRANCH_STATUS',
                detail: `Đổi trạng thái chi nhánh ${branch.name} (${branch.code}) sang "${targetStatus === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}"`,
                entityType: 'BRANCH',
                entityId: branch.id
            });

            return { success: true, branch };
        },

        deleteBranch: async function (id) {
            const check = await this.checkDeleteEligibility('BRANCH', id);
            if (!check.canDelete) {
                const err = new Error(check.reasons[0]?.detail || 'Không thể xóa chi nhánh này.');
                err.eligibility = check;
                throw err;
            }

            const raw = localStorage.getItem(STORAGE_KEYS.BRANCHES);
            let branches = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_BRANCHES));
            const idx = branches.findIndex(b => String(b.id) === String(id) || String(b.code).toUpperCase() === String(id).toUpperCase());
            if (idx === -1) {
                throw new Error(`Không tìm thấy chi nhánh với ID "${id}".`);
            }

            const deleted = branches.splice(idx, 1)[0];
            localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(branches));

            this.logActivity({
                action: 'DELETE_BRANCH',
                detail: `Đã xóa chi nhánh thử nghiệm: ${deleted.name} (${deleted.code})`,
                entityType: 'BRANCH',
                entityId: deleted.id
            });

            return { success: true, deleted };
        },

        exportBranchesExcel: async function (branchesList, filterInfo = {}) {
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            let list = branchesList;
            if (!list || !Array.isArray(list)) {
                const res = await this.getBranches({ limit: 9999 });
                list = res.allFiltered || res.branches || [];
            }

            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên', role: 'SUPER_ADMIN' };
            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = currentAdmin.fullName || 'Quản trị viên';
            workbook.created = new Date();
            workbook.modified = new Date();

            const sheet = workbook.addWorksheet('Danh Sách Chi Nhánh', {
                views: [{ state: 'frozen', xSplit: 3, ySplit: 4, showGridLines: true }]
            });

            // 1. Tiêu đề chính
            sheet.mergeCells('A1:O1');
            const titleCell = sheet.getCell('A1');
            titleCell.value = 'DANH SÁCH CHI NHÁNH — RÊVE CAFÉ & TEA';
            titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF701C20' } };
            sheet.getRow(1).height = 36;

            // 2. Dòng thông tin phụ
            sheet.mergeCells('A2:O2');
            const subTitleCell = sheet.getCell('A2');
            const now = new Date();
            const exportTimeVN = now.toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit'
            });

            const marketNames = {
                'HCM': 'TP. Hồ Chí Minh',
                'HN': 'Hà Nội',
                'DN': 'Đà Nẵng'
            };

            const filterParts = [];
            if (filterInfo.search) filterParts.push(`Từ khóa: "${filterInfo.search}"`);
            if (filterInfo.market && filterInfo.market !== 'all') filterParts.push(`Thị trường: ${marketNames[filterInfo.market] || filterInfo.market}`);
            if (filterInfo.status && filterInfo.status !== 'all') filterParts.push(`Trạng thái: ${filterInfo.status === 'ACTIVE' ? 'Đang hoạt động' : 'Ngừng hoạt động'}`);
            const filterStr = filterParts.length > 0 ? ` | Điều kiện lọc: ${filterParts.join(', ')}` : ' | Điều kiện lọc: Tất cả chi nhánh';

            subTitleCell.value = `Người xuất: Quản trị viên cấp cao | Thời gian xuất: ${exportTimeVN} | Tổng số chi nhánh: ${list.length}${filterStr}`;
            subTitleCell.font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF555555' } };
            subTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            sheet.getRow(2).height = 22;

            // Dòng 3 để trống
            sheet.getRow(3).height = 10;

            // 3. Tiêu đề các cột
            const headers = [
                { header: 'STT', key: 'stt', width: 8 },
                { header: 'Mã Chi Nhánh', key: 'code', width: 16 },
                { header: 'Tên Chi Nhánh', key: 'name', width: 26 },
                { header: 'Thị Trường', key: 'market', width: 18 },
                { header: 'Khu Vực Hiển Thị', key: 'zone', width: 18 },
                { header: 'Địa Chỉ Hiện Hành', key: 'address', width: 44 },
                { header: 'Số Điện Thoại', key: 'phone', width: 16 },
                { header: 'Email Liên Hệ', key: 'email', width: 22 },
                { header: 'Quản Lý Cửa Hàng', key: 'manager', width: 22 },
                { header: 'Số Nhân Viên', key: 'staff', width: 15 },
                { header: 'Diện Tích (m²)', key: 'area', width: 16 },
                { header: 'Sức Chứa (Chỗ)', key: 'capacity', width: 16 },
                { header: 'Ngày Khai Trương', key: 'openedAt', width: 18 },
                { header: 'Giờ Hoạt Động', key: 'hours', width: 18 },
                { header: 'Trạng Thái', key: 'status', width: 18 }
            ];

            const headerRow = sheet.getRow(4);
            headers.forEach((h, i) => {
                const cell = headerRow.getCell(i + 1);
                cell.value = h.header;
                cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF2C1810' } };
                cell.alignment = { vertical: 'middle', horizontal: 'center' };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3EDE4' } };
                sheet.getColumn(i + 1).width = h.width;
            });
            headerRow.height = 28;

            // 4. Dòng dữ liệu
            list.forEach((b, idx) => {
                const rowNum = 5 + idx;
                const r = sheet.getRow(rowNum);
                r.height = 24;

                let formattedDate = '—';
                if (b.openedAt) {
                    const parts = b.openedAt.split('-');
                    if (parts.length === 3) {
                        formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                    } else {
                        formattedDate = b.openedAt;
                    }
                }

                r.getCell(1).value = idx + 1;
                r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };

                r.getCell(2).value = b.code || '—';
                r.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
                r.getCell(2).font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF701C20' } };

                r.getCell(3).value = b.name || '—';
                r.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
                r.getCell(3).font = { name: 'Arial', size: 9.5, bold: true };

                r.getCell(4).value = b.marketName || marketNames[b.marketId] || b.marketId || '—';
                r.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };

                r.getCell(5).value = b.zone || '—';
                r.getCell(5).alignment = { vertical: 'middle', horizontal: 'left' };

                r.getCell(6).value = b.address || '—';
                r.getCell(6).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

                r.getCell(7).value = b.phone || '—';
                r.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };

                r.getCell(8).value = b.email || '—';
                r.getCell(8).alignment = { vertical: 'middle', horizontal: 'left' };

                r.getCell(9).value = b.managerName || '—';
                r.getCell(9).alignment = { vertical: 'middle', horizontal: 'left' };

                r.getCell(10).value = Number(b.staffCount) || 0;
                r.getCell(10).alignment = { vertical: 'middle', horizontal: 'right' };
                r.getCell(10).numFmt = '#,##0';

                r.getCell(11).value = Number(b.area) || 0;
                r.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' };
                r.getCell(11).numFmt = '#,##0';

                r.getCell(12).value = Number(b.capacity) || 0;
                r.getCell(12).alignment = { vertical: 'middle', horizontal: 'right' };
                r.getCell(12).numFmt = '#,##0';

                r.getCell(13).value = formattedDate;
                r.getCell(13).alignment = { vertical: 'middle', horizontal: 'center' };

                r.getCell(14).value = (b.openTime && b.closeTime) ? `${b.openTime} – ${b.closeTime}` : '07:00 – 22:30';
                r.getCell(14).alignment = { vertical: 'middle', horizontal: 'center' };

                const isActive = b.status === 'ACTIVE';
                r.getCell(15).value = isActive ? 'Đang hoạt động' : 'Ngừng hoạt động';
                r.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' };
                r.getCell(15).font = { name: 'Arial', size: 9.5, bold: true, color: isActive ? { argb: 'FF2E7D32' } : { argb: 'FFC62828' } };

                for (let col = 1; col <= 15; col++) {
                    const cell = r.getCell(col);
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        bottom: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        left: { style: 'thin', color: { argb: 'FFE6DCD2' } },
                        right: { style: 'thin', color: { argb: 'FFE6DCD2' } }
                    };
                    if (idx % 2 === 1) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFAF6' } };
                    }
                }
            });

            // AutoFilter
            sheet.autoFilter = {
                from: { row: 4, column: 1 },
                to: { row: 4 + list.length, column: 15 }
            };

            const pad = (n) => String(n).padStart(2, '0');
            const fileStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
            const fileName = `REVE_Danh_Sach_Chi_Nhanh_${fileStamp}.xlsx`;

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
            return { success: true, fileName };
        },

        // 5. DỊCH VỤ QUẢN LÝ KHÁCH HÀNG
        // ========================================================
        // FE-05D: DỊCH VỤ QUẢN LÝ KHÁCH HÀNG (CUSTOMERS API)
        // ========================================================
        ensureCustomersLoaded: async function () {
            let raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
            let list = null;
            if (raw) {
                try {
                    list = JSON.parse(raw);
                    // Kiểm tra phiên bản mới: đủ 600 hồ sơ và không còn trường membershipTier cũ
                    if (!Array.isArray(list) || list.length < 600 || list[0].membershipTier) {
                        list = null;
                    }
                } catch (e) {
                    list = null;
                }
            }

            if (!list) {
                const candidates = [
                    '/admin/data/customers_master.json',
                    'data/customers_master.json',
                    'admin/data/customers_master.json'
                ];
                for (const url of candidates) {
                    try {
                        const resp = await fetch(url);
                        if (resp.ok) {
                            const text = await resp.text();
                            if (text.trim().startsWith('[') || text.trim().startsWith('{')) {
                                const parsed = JSON.parse(text);
                                if (Array.isArray(parsed) && parsed.length >= 600) {
                                    list = parsed;
                                    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(list));
                                    break;
                                }
                            }
                        }
                    } catch (err) {
                        // Tiếp tục thử URL tiếp theo
                    }
                }
                if (!list) {
                    console.error('[ensureCustomersLoaded] Không thể tải customers_master.json từ các đường dẫn dự phòng.');
                }
            }

            return list || [];
        },

        getCustomersSync: function () {
            const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
            if (raw) {
                try {
                    const list = JSON.parse(raw);
                    if (Array.isArray(list) && list.length >= 600 && !list[0].membershipTier) {
                        return list;
                    }
                } catch (e) {}
            }
            return [];
        },

        _normalizeViText: function (str) {
            return String(str || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toLowerCase()
                .trim();
        },

        _getCustomerDataCutoff: function (list) {
            let maxTs = 0;
            (list || []).forEach(c => {
                if (c && c.lastOrderAt) {
                    const t = new Date(String(c.lastOrderAt).replace(' ', 'T')).getTime();
                    if (!Number.isNaN(t) && t > maxTs) maxTs = t;
                }
            });
            if (!maxTs) return '2026-11-30';
            const d = new Date(maxTs);
            const pad2 = n => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        },

        _filterCustomersByScope: function (customers) {
            const currentAdmin = this.getCurrentAdmin();
            if (!currentAdmin) return customers;
            const enforced = this._enforceScope({});
            if (enforced.branchCode && enforced.branchCode !== 'all') {
                return customers.filter(c => {
                    if (c.primaryBranchCode) return c.primaryBranchCode === enforced.branchCode;
                    if (Array.isArray(c.recentOrders) && c.recentOrders.some(o => o.branchCode === enforced.branchCode)) return true;
                    return false;
                });
            }
            if (enforced.marketId && enforced.marketId !== 'all') {
                return customers.filter(c => {
                    if (c.primaryBranchCode) return String(c.primaryBranchCode).startsWith(enforced.marketId + '-');
                    if (Array.isArray(c.recentOrders) && c.recentOrders.some(o => String(o.branchCode || '').startsWith(enforced.marketId + '-'))) return true;
                    return false;
                });
            }
            return customers;
        },

        getCustomers: async function (filters = {}) {
            await simulateNetworkDelay(120);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('CUSTOMERS', 'view');

            let customers = await this.ensureCustomersLoaded();
            customers = this._filterCustomersByScope(customers);

            // 1. Tìm kiếm (hỗ trợ tiếng Việt có dấu & không dấu)
            if (filters.search) {
                const sRaw = filters.search.toLowerCase().trim();
                const sNorm = this._normalizeViText(filters.search);
                customers = customers.filter(c =>
                    (c.name || '').toLowerCase().includes(sRaw) ||
                    this._normalizeViText(c.name).includes(sNorm) ||
                    (c.customerCode || '').toLowerCase().includes(sRaw) ||
                    (c.phone || '').includes(sRaw) ||
                    (c.email || '').toLowerCase().includes(sRaw)
                );
            }

            // 2. Lọc theo trạng thái tài khoản
            if (filters.status && filters.status !== 'all') {
                customers = customers.filter(c => c.status === filters.status);
            }

            // 3. Lọc theo nhóm hành vi tiêu dùng
            if (filters.behaviorGroup && filters.behaviorGroup !== 'all') {
                customers = customers.filter(c => c.behaviorGroup === filters.behaviorGroup);
            }

            // 4. Sắp xếp
            const sortKey = filters.sort || 'spend_desc';
            customers = [...customers].sort((a, b) => {
                switch (sortKey) {
                    case 'spend_desc':
                        return (b.totalSpend || 0) - (a.totalSpend || 0);
                    case 'spend_asc':
                        return (a.totalSpend || 0) - (b.totalSpend || 0);
                    case 'orders_desc':
                        return (b.completedOrders || 0) - (a.completedOrders || 0);
                    case 'points_desc':
                        return (b.currentPoints || 0) - (a.currentPoints || 0);
                    case 'recent_desc':
                        return (b.lastOrderAt || '').localeCompare(a.lastOrderAt || '');
                    case 'recent_asc':
                        if (!a.lastOrderAt) return 1;
                        if (!b.lastOrderAt) return -1;
                        return (a.lastOrderAt || '').localeCompare(b.lastOrderAt || '');
                    case 'code_asc':
                        return (a.customerCode || '').localeCompare(b.customerCode || '');
                    default:
                        return (b.totalSpend || 0) - (a.totalSpend || 0);
                }
            });

            // 5. Phân trang
            const totalCount = customers.length;
            const page = parseInt(filters.page, 10) || 1;
            const pageSize = parseInt(filters.pageSize, 10) || 10;
            const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
            const startIdx = (page - 1) * pageSize;
            const pagedItems = customers.slice(startIdx, startIdx + pageSize);

            return {
                data: pagedItems,
                totalCount,
                page,
                pageSize,
                totalPages,
                allFiltered: customers
            };
        },

        getCustomerById: async function (id) {
            await simulateNetworkDelay(80);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('CUSTOMERS', 'view');

            const customers = await this.ensureCustomersLoaded();
            const scoped = this._filterCustomersByScope(customers);
            const customer = scoped.find(c => Number(c.id) === Number(id) || String(c.customerCode).toUpperCase() === String(id).toUpperCase());
            if (!customer) throw new Error(`Không tìm thấy hồ sơ khách hàng trong phạm vi quyền (ID "${id}").`);

            const copy = JSON.parse(JSON.stringify(customer));
            if (currentAdmin) {
                const enforced = this._enforceScope({});
                if (enforced.branchCode && enforced.branchCode !== 'all' && Array.isArray(copy.recentOrders)) {
                    copy.recentOrders = copy.recentOrders.filter(o => o.branchCode === enforced.branchCode);
                } else if (enforced.marketId && enforced.marketId !== 'all' && Array.isArray(copy.recentOrders)) {
                    copy.recentOrders = copy.recentOrders.filter(o => String(o.branchCode || '').startsWith(enforced.marketId + '-'));
                }
            }
            return copy;
        },

        updateCustomer: async function (id, data) {
            await simulateNetworkDelay(50);
            // FE-05D.2: Chặn hoàn toàn việc chỉnh sửa thông tin cá nhân khách hàng từ mọi vai trò quản trị (kể cả SUPER_ADMIN).
            throw new Error('Không được phép chỉnh sửa thông tin cá nhân khách hàng từ trang quản trị (áp dụng cho mọi vai trò, kể cả SUPER_ADMIN). Khách hàng chỉ được tự cập nhật tại trang tài khoản cá nhân trên Website.');
        },

        toggleCustomerLock: async function (id, reason = '') {
            await simulateNetworkDelay(150);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('CUSTOMERS', 'edit');

            let customers = await this.ensureCustomersLoaded();
            const index = customers.findIndex(c => Number(c.id) === Number(id));
            if (index === -1) throw new Error('Không tìm thấy hồ sơ khách hàng.');

            const currentStatus = customers[index].status;
            if (currentStatus === 'ACTIVE') {
                if (!reason || reason.trim().length < 5) {
                    throw new Error('Vui lòng nhập lý do khóa tài khoản rõ ràng (tối thiểu 5 ký tự).');
                }
                customers[index].status = 'LOCKED';
                customers[index].lockReason = reason.trim();
                customers[index].lockedAt = new Date().toISOString();

                this.logActivity({
                    actionType: 'LOCK_CUSTOMER_ACCOUNT',
                    actionDesc: `Tạm khóa tài khoản ${customers[index].customerCode} - ${customers[index].name}. Lý do: ${customers[index].lockReason}`,
                    targetType: 'CUSTOMER',
                    targetId: customers[index].id
                });
            } else {
                customers[index].status = 'ACTIVE';
                customers[index].lockReason = '';
                customers[index].unlockedAt = new Date().toISOString();

                this.logActivity({
                    actionType: 'UNLOCK_CUSTOMER_ACCOUNT',
                    actionDesc: `Mở khóa tài khoản ${customers[index].customerCode} - ${customers[index].name}`,
                    targetType: 'CUSTOMER',
                    targetId: customers[index].id
                });
            }

            localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
            return customers[index];
        },

        getCustomerKpiMetrics: function (period = 'all_time', customRange = {}) {
            const rawList = this.getCustomersSync();
            const list = this._filterCustomersByScope(rawList);
            const totalReg = list.length;
            const cutoffStr = this._getCustomerDataCutoff(rawList);

            let startTs = null;
            let endTs = null;
            let periodLabel = 'Toàn bộ thời gian (Lũy kế)';

            if (period === 'month' || period === 'this_month') {
                const mVal = customRange.month || cutoffStr.substring(0, 7);
                const [y, m] = mVal.split('-').map(Number);
                if (y && m) {
                    startTs = new Date(y, m - 1, 1, 0, 0, 0).getTime();
                    endTs = new Date(y, m, 0, 23, 59, 59, 999).getTime();
                    periodLabel = `Tháng ${String(m).padStart(2, '0')}/${y}`;
                }
            } else if (period === 'last_month') {
                const [cy, cm] = cutoffStr.substring(0, 7).split('-').map(Number);
                const d = new Date(cy, cm - 2, 1);
                startTs = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0).getTime();
                endTs = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
                periodLabel = `Tháng ${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
            } else if (period === 'quarter' || period === 'this_quarter') {
                const qVal = customRange.quarter || `${cutoffStr.substring(0, 4)}-Q${Math.ceil(Number(cutoffStr.substring(5, 7)) / 3)}`;
                const mQ = qVal.match(/^(\d{4})-Q([1-4])$/);
                if (mQ) {
                    const y = Number(mQ[1]);
                    const q = Number(mQ[2]);
                    startTs = new Date(y, (q - 1) * 3, 1, 0, 0, 0).getTime();
                    endTs = new Date(y, q * 3, 0, 23, 59, 59, 999).getTime();
                    periodLabel = `Quý ${q}/${y}`;
                }
            } else if (period === 'year' || period === 'this_year') {
                const y = Number(customRange.year || cutoffStr.substring(0, 4));
                startTs = new Date(y, 0, 1, 0, 0, 0).getTime();
                endTs = new Date(y, 11, 31, 23, 59, 59, 999).getTime();
                periodLabel = `Năm ${y}`;
            } else if (period === 'custom' && (customRange.fromDate || customRange.toDate)) {
                startTs = customRange.fromDate ? new Date(customRange.fromDate + 'T00:00:00').getTime() : 0;
                endTs = customRange.toDate ? new Date(customRange.toDate + 'T23:59:59').getTime() : Date.now();
                const fmtD = s => s ? s.split('-').reverse().join('/') : '...';
                periodLabel = `Từ ${fmtD(customRange.fromDate)} đến ${fmtD(customRange.toDate)}`;
            }

            let newCustomers = 0;
            let buyingCustomers = 0;
            let repeatCustomers = 0;

            list.forEach(c => {
                const completed = Number(c.completedOrders || 0);
                if (completed <= 0) return;

                const firstTs = c.firstOrderAt ? new Date(String(c.firstOrderAt).replace(' ', 'T')).getTime() : NaN;
                const lastTs = c.lastOrderAt ? new Date(String(c.lastOrderAt).replace(' ', 'T')).getTime() : NaN;

                if (startTs == null || endTs == null) {
                    buyingCustomers++;
                    newCustomers++;
                    if (completed >= 2) repeatCustomers++;
                    return;
                }

                const ordersInRange = Array.isArray(c.recentOrders)
                    ? c.recentOrders.filter(o => {
                        if (o.orderStatus !== 'COMPLETED') return false;
                        const ot = o.createdAt ? new Date(String(o.createdAt).replace(' ', 'T')).getTime() : NaN;
                        return !Number.isNaN(ot) && ot >= startTs && ot <= endTs;
                    }).length
                    : 0;

                const activeInPeriod = ordersInRange > 0 || (!Number.isNaN(lastTs) && lastTs >= startTs && lastTs <= endTs) || (!Number.isNaN(firstTs) && firstTs >= startTs && firstTs <= endTs);
                if (!activeInPeriod) return;

                buyingCustomers++;
                const isNewInPeriod = !Number.isNaN(firstTs) && firstTs >= startTs && firstTs <= endTs;
                if (isNewInPeriod) newCustomers++;

                const returnedFromBefore = !Number.isNaN(firstTs) && firstTs < startTs;
                const multiInPeriod = ordersInRange >= 2 || (isNewInPeriod && completed >= 2 && lastTs <= endTs);
                if (returnedFromBefore || multiInPeriod) {
                    repeatCustomers++;
                }
            });

            const repeatRate = buyingCustomers > 0
                ? Number(((repeatCustomers / buyingCustomers) * 100).toFixed(1))
                : 0;

            return {
                totalRegistered: totalReg,
                newCustomers,
                repeatCustomers,
                buyingCustomers,
                repeatRate,
                periodLabel,
                dataCutoffDate: cutoffStr.split('-').reverse().join('/')
            };
        },

        exportCustomersExcel: async function (customersList, filterInfo = {}) {
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('CUSTOMERS', 'export');

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            let list = Array.isArray(customersList) ? customersList.slice() : null;
            if (!list) {
                const res = await this.getCustomers({
                    search: filterInfo.search || '',
                    status: filterInfo.status || 'all',
                    behaviorGroup: filterInfo.behavior || 'all',
                    sort: filterInfo.sort || 'spend_desc',
                    page: 1,
                    pageSize: 50000
                });
                list = res.allFiltered || res.data || [];
            } else {
                list = this._filterCustomersByScope(list);
            }

            if (list.length === 0) {
                throw new Error('Không có khách hàng nào phù hợp với bộ lọc hiện tại để xuất Excel.');
            }

            const adminName = currentAdmin ? (currentAdmin.fullName || currentAdmin.username) : 'Quản trị viên';
            const adminRole = currentAdmin ? formatRoleName(currentAdmin.role || currentAdmin.roleName) : 'Quản trị viên';
            const enforced = currentAdmin ? this._enforceScope({}) : {};
            const scopeLabel = (enforced.branchCode && enforced.branchCode !== 'all')
                ? `Chi nhánh ${enforced.branchCode}`
                : ((enforced.marketId && enforced.marketId !== 'all') ? `Thị trường ${enforced.marketId}` : 'Toàn chuỗi');

            const cutoffStr = this._getCustomerDataCutoff(list).split('-').reverse().join('/');
            const now = new Date();
            const exportTimeVN = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', hour12: false
            }).format(now).replace(',', '');

            const periodLabel = filterInfo.periodLabel || 'Toàn bộ thời gian (Lũy kế)';
            const metaLine = `Kỳ thống kê: ${periodLabel} | Phạm vi: ${scopeLabel} | Ngày chốt dữ liệu: ${cutoffStr} | Người xuất: ${adminName} (${adminRole}) | Ngày xuất: ${exportTimeVN}`;

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea';
            workbook.created = now;

            const headers = [
                'STT',
                'Mã khách hàng',
                'Họ và tên',
                'Số điện thoại',
                'Email',
                'Địa chỉ mặc định',
                'Nhóm hành vi',
                'Ngày đăng ký',
                'Đơn hoàn tất',
                'Đơn hủy',
                'Tổng chi tiêu (đ)',
                'Giá trị đơn TB (đ)',
                'Điểm khả dụng',
                'Tổng điểm tích lũy',
                'Lần mua gần nhất',
                'Trạng thái'
            ];

            const sheet = this._initReveExcelSheet(
                workbook,
                'Danh sách khách hàng',
                'BÁO CÁO DANH SÁCH KHÁCH HÀNG',
                metaLine,
                headers
            );

            const behaviorLabels = {
                'regular': 'Khách hàng thường xuyên',
                'repeat': 'Khách hàng mua lại',
                'new': 'Khách hàng mới',
                'inactive': 'Lâu chưa quay lại',
                'no_orders': 'Chưa phát sinh giao dịch'
            };

            const fmtDateOnly = (val) => {
                if (!val) return '—';
                const dt = new Date(String(val).replace(' ', 'T'));
                if (Number.isNaN(dt.getTime())) return String(val);
                const pad2 = n => String(n).padStart(2, '0');
                return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
            };

            const fmtDateTime = (val) => {
                if (!val) return '—';
                const dt = new Date(String(val).replace(' ', 'T'));
                if (Number.isNaN(dt.getTime())) return String(val);
                const pad2 = n => String(n).padStart(2, '0');
                return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())} ${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
            };

            list.forEach((c, idx) => {
                const completed = Number(c.completedOrders) || 0;
                const cancelled = Number(c.cancelledOrders) || 0;
                const spend = Math.round(Number(c.totalSpend) || 0);
                const aov = Math.round(Number(c.aov || (completed > 0 ? spend / completed : 0)));
                const curPts = Number(c.currentPoints) || 0;
                const totPts = Number(c.totalPointsEarned || (spend > 0 ? Math.floor(spend / 10000) : 0));

                const row = sheet.addRow([
                    idx + 1,
                    String(c.customerCode || `KH-${String(c.id).padStart(5, '0')}`),
                    c.name || '—',
                    String(c.phone || '—'),
                    c.email || '—',
                    c.address || '—',
                    c.behaviorGroupLabel || behaviorLabels[c.behaviorGroup] || 'Khách hàng',
                    fmtDateOnly(c.registeredAt),
                    completed,
                    cancelled,
                    spend,
                    aov,
                    curPts,
                    totPts,
                    fmtDateTime(c.lastOrderAt),
                    c.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa'
                ]);

                if (row && typeof row.getCell === 'function') {
                    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(2).numFmt = '@';
                    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(4).numFmt = '@';
                    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' };
                    [9, 10, 13, 14].forEach(ci => {
                        row.getCell(ci).numFmt = '#,##0';
                        row.getCell(ci).alignment = { vertical: 'middle', horizontal: 'right' };
                    });
                    [11, 12].forEach(ci => {
                        row.getCell(ci).numFmt = '#,##0 "đ"';
                        row.getCell(ci).alignment = { vertical: 'middle', horizontal: 'right' };
                    });
                    row.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(16).alignment = { vertical: 'middle', horizontal: 'center' };
                }
            });

            this._finalizeReveExcelSheet(sheet, {
                minWidths: { 1: 6, 2: 15, 3: 24, 4: 15, 5: 26, 6: 36, 7: 22, 8: 14, 11: 18, 12: 18, 15: 18, 16: 14 }
            });

            const pad2 = n => String(n).padStart(2, '0');
            const vnDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
            const fileName = `REVE_KhachHang_${vnDate.getFullYear()}${pad2(vnDate.getMonth() + 1)}${pad2(vnDate.getDate())}_${pad2(vnDate.getHours())}${pad2(vnDate.getMinutes())}.xlsx`;

            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof document !== 'undefined' && document && document.createElement && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            this.logActivity({
                actionType: 'EXPORT_CUSTOMERS_EXCEL',
                actionDesc: `Xuất file Excel danh sách khách hàng (${list.length} hồ sơ): ${fileName}`,
                targetType: 'CUSTOMER',
                result: 'TRIGGERED_DOWNLOAD'
            });

            return { success: true, fileName, count: list.length, buffer };
        },

        // ========================================================
        // 6. DỊCH VỤ KHUYẾN MÃI, FLASH SALE & ĐIỂM THƯỞNG (FE-05E)
        // ========================================================

        ensurePromotionsLoaded: async function () {
            let vouchers = null;
            let flashSales = null;
            let gifts = null;
            let txns = null;
            let config = null;

            try {
                const rawV = localStorage.getItem(STORAGE_KEYS.VOUCHERS);
                if (rawV) {
                    const parsed = JSON.parse(rawV);
                    if (Array.isArray(parsed) && parsed.length >= 8 && parsed.some(v => v.code === 'VIPREVE')) {
                        vouchers = parsed;
                    }
                }
                const rawFS = localStorage.getItem(STORAGE_KEYS.FLASH_SALES);
                if (rawFS) {
                    const parsed = JSON.parse(rawFS);
                    if (Array.isArray(parsed) && parsed.length >= 4) flashSales = parsed;
                }

                const rawG = localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS);
                if (rawG) {
                    const parsed = JSON.parse(rawG);
                    if (Array.isArray(parsed) && parsed.length >= 6) gifts = parsed;
                }

                const rawT = localStorage.getItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS);
                if (rawT) {
                    const parsed = JSON.parse(rawT);
                    if (Array.isArray(parsed) && parsed.length >= 10) txns = parsed;
                }

                const rawC = localStorage.getItem(STORAGE_KEYS.LOYALTY_CONFIG);
                if (rawC) config = JSON.parse(rawC);
            } catch (e) {}

            // Nếu thiếu bất kỳ dữ liệu nào, tải từ promotions_master.json
            if (!vouchers || !flashSales || !gifts || !txns) {
                const candidates = [
                    '/admin/data/promotions_master.json',
                    'data/promotions_master.json',
                    'admin/data/promotions_master.json'
                ];
                for (const url of candidates) {
                    try {
                        const resp = await fetch(url);
                        if (resp.ok) {
                            const text = await resp.text();
                            if (text.trim().startsWith('{')) {
                                const master = JSON.parse(text);
                                if (master.vouchers) {
                                    vouchers = master.vouchers;
                                    localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                                }
                                if (master.flashSales) {
                                    flashSales = master.flashSales;
                                    localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
                                }
                                if (master.loyaltyGifts) {
                                    gifts = master.loyaltyGifts;
                                    localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
                                }
                                if (master.loyaltyTransactions) {
                                    txns = master.loyaltyTransactions;
                                    localStorage.setItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS, JSON.stringify(txns));
                                }
                                if (master.loyaltyConfig) {
                                    config = master.loyaltyConfig;
                                    localStorage.setItem(STORAGE_KEYS.LOYALTY_CONFIG, JSON.stringify(config));
                                }
                                break;
                            }
                        }
                    } catch (err) {}
                }
            }

            return {
                vouchers: vouchers || [],
                flashSales: flashSales || [],
                loyaltyGifts: gifts || [],
                loyaltyTransactions: txns || [],
                loyaltyConfig: config || { vndPerPoint: 10000, enabled: true }
            };
        },

        // --- 6.1. VOUCHERS API ---
        _computeEffectiveVoucherStatus: function (v) {
            if (!v) return 'PAUSED';
            if (v.requiresUpdate || v.status === 'NEEDS_UPDATE') return 'NEEDS_UPDATE';
            if (v.status === 'DISCONTINUED') return 'DISCONTINUED';
            if (v.status === 'PAUSED') return 'PAUSED';
            const now = Date.now();
            if (v.endDate) {
                const endTs = new Date(String(v.endDate).split('T')[0] + 'T23:59:59').getTime();
                if (!Number.isNaN(endTs) && now > endTs) return 'EXPIRED';
            }
            const used = Number(v.usedCount || v.usageCount || 0);
            if (v.usageLimit && used >= Number(v.usageLimit)) return 'DEPLETED';
            if (v.startDate) {
                const startTs = new Date(String(v.startDate).split('T')[0] + 'T00:00:00').getTime();
                if (!Number.isNaN(startTs) && now < startTs) return 'UPCOMING';
            }
            return 'ACTIVE';
        },

        getPromotions: async function (filters = {}) {
            await simulateNetworkDelay(100);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PROMOTIONS', 'view');
            await this.ensurePromotionsLoaded();

            let vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]').map(v => ({
                ...v,
                effectiveStatus: this._computeEffectiveVoucherStatus(v)
            }));

            // 1. Tìm kiếm (mã voucher hoặc tên chương trình)
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                vouchers = vouchers.filter(v =>
                    (v.code || '').toLowerCase().includes(s) ||
                    (v.name || '').toLowerCase().includes(s) ||
                    (v.description || '').toLowerCase().includes(s)
                );
            }

            // 2. Lọc loại ưu đãi
            if (filters.type && filters.type !== 'all') {
                vouchers = vouchers.filter(v => v.discountType === filters.type);
            }

            // 3. Lọc trạng thái thực tế
            if (filters.status && filters.status !== 'all') {
                vouchers = vouchers.filter(v => v.effectiveStatus === filters.status);
            }

            // 4. Lọc phạm vi kênh
            if (filters.scope && filters.scope !== 'all') {
                vouchers = vouchers.filter(v => {
                    const ch = v.applicableChannels || ['all'];
                    return ch.includes('all') || ch.includes(filters.scope);
                });
            }

            // 5. Sắp xếp
            if (filters.sort === 'used_desc') {
                vouchers.sort((a, b) => (b.usedCount || 0) - (a.usedCount || 0));
            } else if (filters.sort === 'discount_desc') {
                vouchers.sort((a, b) => (b.discountValue || 0) - (a.discountValue || 0));
            } else if (filters.sort === 'code_asc') {
                vouchers.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
            } else {
                vouchers.sort((a, b) => (a.id || 0) - (b.id || 0));
            }

            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalCount = vouchers.length;
            const totalPages = Math.ceil(totalCount / pageSize) || 1;
            const startIndex = (page - 1) * pageSize;
            const pagedData = vouchers.slice(startIndex, startIndex + pageSize);

            return {
                totalCount,
                page,
                pageSize,
                totalPages,
                data: pagedData,
                allFiltered: vouchers
            };
        },

        getPromotionById: async function (id) {
            await simulateNetworkDelay(80);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PROMOTIONS', 'view');
            await this.ensurePromotionsLoaded();
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const voucher = vouchers.find(v => v.id === Number(id) || v.code === String(id));
            if (!voucher) throw new Error('Không tìm thấy mã voucher.');

            const allOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');
            const linkedOrders = allOrders
                .filter(o => String(o.voucherCode || '').toUpperCase() === String(voucher.code || '').toUpperCase())
                .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
                .slice(0, 10)
                .map(o => ({
                    orderCode: o.orderCode,
                    customerName: o.customerName || 'Khách vãng lai',
                    createdAt: o.createdAt,
                    discountAmount: Number(o.voucherDiscount || o.discountAmount || o.shippingDiscount || 0),
                    totalAmount: Number(o.totalPayment || 0)
                }));

            return {
                ...voucher,
                effectiveStatus: this._computeEffectiveVoucherStatus(voucher),
                recentOrders: linkedOrders
            };
        },

        savePromotion: async function (promoData) {
            await simulateNetworkDelay(150);
            await this.ensurePromotionsLoaded();
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');

            if (!promoData.code || !promoData.code.trim()) {
                throw new Error('Mã voucher không được để trống.');
            }
            if (!promoData.name || !promoData.name.trim()) {
                throw new Error('Tên chương trình khuyến mãi không được để trống.');
            }

            const cleanCode = promoData.code.trim().toUpperCase();
            const discountVal = Number(promoData.discountValue);
            if (isNaN(discountVal) || discountVal <= 0) {
                throw new Error('Giá trị giảm phải là số lớn hơn 0.');
            }
            if (promoData.discountType === 'PERCENT' && discountVal > 100) {
                throw new Error('Phần trăm giảm giá không được vượt quá 100%.');
            }

            const minOrder = Number(promoData.minOrderValue || 0);
            if (minOrder < 0) throw new Error('Giá trị đơn hàng tối thiểu không được âm.');

            const maxDisc = Number(promoData.maxDiscount || 0);
            if (maxDisc < 0) throw new Error('Mức giảm tối đa không được âm.');

            if (promoData.startDate && promoData.endDate && promoData.startDate > promoData.endDate) {
                throw new Error('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
            }

            if (promoData.id) {
                const index = vouchers.findIndex(v => v.id === Number(promoData.id));
                if (index === -1) throw new Error('Không tìm thấy voucher để cập nhật.');

                vouchers[index] = {
                    ...vouchers[index],
                    code: cleanCode,
                    name: promoData.name.trim(),
                    description: promoData.description || '',
                    discountType: promoData.discountType || 'PERCENT',
                    discountValue: discountVal,
                    maxDiscount: maxDisc,
                    minOrderValue: minOrder,
                    usageLimit: Number(promoData.usageLimit || 0),
                    perCustomerLimit: Number(promoData.perCustomerLimit || 1),
                    applicableChannels: promoData.applicableChannels || ['all'],
                    applicableCategories: promoData.applicableCategories || ['all'],
                    startDate: promoData.startDate || vouchers[index].startDate,
                    endDate: promoData.endDate || vouchers[index].endDate,
                    isNewCustomerOnly: Boolean(promoData.isNewCustomerOnly),
                    status: promoData.status || vouchers[index].status || 'ACTIVE',
                    requiresUpdate: false,
                    updateReason: null,
                    updatedAt: new Date().toISOString()
                };

                localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                this.logActivity({
                    action: 'UPDATE_VOUCHER',
                    detail: `Cập nhật thông tin mã voucher "${cleanCode}" (${promoData.name.trim()})`,
                    entityType: 'PROMOTION',
                    entityId: promoData.id
                });
                return vouchers[index];
            } else {
                if (vouchers.some(v => v.code === cleanCode)) {
                    throw new Error(`Mã voucher "${cleanCode}" đã tồn tại trong hệ thống.`);
                }

                const newId = vouchers.length > 0 ? Math.max(...vouchers.map(v => v.id || 0)) + 1 : 1;
                const newPromo = {
                    id: newId,
                    code: cleanCode,
                    name: promoData.name.trim(),
                    description: promoData.description || '',
                    discountType: promoData.discountType || 'PERCENT',
                    discountValue: discountVal,
                    maxDiscount: maxDisc,
                    minOrderValue: minOrder,
                    usageLimit: Number(promoData.usageLimit || 0),
                    usedCount: 0,
                    perCustomerLimit: Number(promoData.perCustomerLimit || 1),
                    applicableChannels: promoData.applicableChannels || ['all'],
                    applicableCategories: promoData.applicableCategories || ['all'],
                    startDate: promoData.startDate || new Date().toISOString().slice(0, 10),
                    endDate: promoData.endDate || '2026-12-31',
                    isNewCustomerOnly: Boolean(promoData.isNewCustomerOnly),
                    status: 'ACTIVE',
                    requiresUpdate: false,
                    updateReason: null,
                    stats: {
                        totalRevenue: 0,
                        totalDiscount: 0,
                        orderCount: 0,
                        customerCount: 0,
                        aov: 0
                    },
                    createdAt: new Date().toISOString()
                };

                vouchers.unshift(newPromo);
                localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                this.logActivity({
                    action: 'CREATE_VOUCHER',
                    detail: `Tạo mới mã voucher "${cleanCode}": giảm ${discountVal}${promoData.discountType === 'PERCENT' ? '%' : 'đ'}`,
                    entityType: 'PROMOTION',
                    entityId: newId
                });
                return newPromo;
            }
        },

        deletePromotion: async function (id) {
            await simulateNetworkDelay(120);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PROMOTIONS', 'edit');
            await this.ensurePromotionsLoaded();
            let vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const index = vouchers.findIndex(v => v.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy mã voucher để xóa.');

            const target = vouchers[index];
            if ((target.usedCount || target.usageCount || 0) > 0) {
                // Bảo toàn lịch sử: chuyển sang Ngừng áp dụng
                target.status = 'DISCONTINUED';
                localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
                this.logActivity({
                    actionType: 'DEACTIVATE_VOUCHER',
                    actionDesc: `Ngừng áp dụng voucher "${target.code}" đã phát sinh ${target.usedCount || target.usageCount} lượt dùng`,
                    targetType: 'PROMOTION',
                    targetId: id
                });
                return { softDeleted: true, ...target };
            }

            if (currentAdmin) this._assertServiceAccess('PROMOTIONS', 'delete');
            const deleted = vouchers.splice(index, 1)[0];
            localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
            this.logActivity({
                actionType: 'DELETE_VOUCHER',
                actionDesc: `Xóa mã voucher "${deleted.code}"`,
                targetType: 'PROMOTION',
                targetId: id
            });
            return deleted;
        },

        togglePromotionStatus: async function (id) {
            await simulateNetworkDelay(100);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PROMOTIONS', 'edit');
            await this.ensurePromotionsLoaded();
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const index = vouchers.findIndex(v => v.id === Number(id));
            if (index === -1) throw new Error('Không tìm thấy mã voucher.');

            const v = vouchers[index];
            const eff = this._computeEffectiveVoucherStatus(v);
            if (eff === 'NEEDS_UPDATE') {
                throw new Error('Mã giảm giá này cần cập nhật điều kiện áp dụng trước khi kích hoạt.');
            }
            if (eff === 'DEPLETED') {
                throw new Error(`Mã "${v.code}" đã hết lượt sử dụng (${v.usedCount}/${v.usageLimit}).`);
            }
            if (eff === 'EXPIRED') {
                throw new Error(`Mã "${v.code}" đã hết hạn sử dụng.`);
            }

            const current = v.status;
            vouchers[index].status = current === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
            localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(vouchers));
            return vouchers[index];
        },

        getPromotionKpiMetrics: function () {
            const vouchers = JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS) || '[]');
            const totalVouchers = vouchers.length;
            const activeVouchers = vouchers.filter(v => this._computeEffectiveVoucherStatus(v) === 'ACTIVE').length;
            const totalUsages = vouchers.reduce((acc, v) => acc + (v.usedCount || v.usageCount || 0), 0);
            const totalDiscount = vouchers.reduce((acc, v) => acc + (v.stats?.totalDiscount || v.totalDiscountSpent || 0), 0);

            return {
                totalVouchers,
                activeVouchers,
                totalUsages,
                totalDiscount
            };
        },

        // --- 6.2. FLASH SALES API ---
        getFlashSales: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();

            let flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const now = new Date().getTime();

            // Tự động đồng bộ trạng thái thực tế theo thứ tự ưu tiên:
            // ENDED > OUT_OF_STOCK > PAUSED > UPCOMING > HAPPENING
            flashSales.forEach(fs => {
                const start = new Date(fs.startTime).getTime();
                const end = new Date(fs.endTime).getTime();
                const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
                const quota = Number(fs.stockQuota || fs.maxQty || 0);
                if (now > end) {
                    fs.status = 'ENDED';
                } else if (quota > 0 && sold >= quota) {
                    fs.status = 'OUT_OF_STOCK';
                } else if (!fs.isActive) {
                    fs.status = 'PAUSED';
                } else if (now < start) {
                    fs.status = 'UPCOMING';
                } else {
                    fs.status = 'HAPPENING';
                }
            });

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                flashSales = flashSales.filter(fs =>
                    (fs.code || '').toLowerCase().includes(s) ||
                    (fs.title || '').toLowerCase().includes(s) ||
                    (fs.productName || '').toLowerCase().includes(s)
                );
            }

            if (filters.status && filters.status !== 'all') {
                flashSales = flashSales.filter(fs => fs.status === filters.status);
            }

            return {
                totalCount: flashSales.length,
                total: flashSales.length,
                data: flashSales
            };
        },

        getFlashSaleById: async function (id) {
            await simulateNetworkDelay(80);
            await this.ensurePromotionsLoaded();
            const flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const item = flashSales.find(fs => fs.id === Number(id));
            if (!item) throw new Error('Không tìm thấy chương trình Flash Sale.');
            return item;
        },

        checkFlashSaleConflict: async function (productId, startTime, endTime, excludeId = null) {
            await simulateNetworkDelay(50);
            await this.ensurePromotionsLoaded();
            const flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');

            const reqStart = new Date(startTime).getTime();
            const reqEnd = new Date(endTime).getTime();

            const conflict = flashSales.find(fs => {
                if (excludeId && fs.id === Number(excludeId)) return false;
                if (fs.productId !== Number(productId)) return false;
                if (!fs.isActive) return false;

                const curStart = new Date(fs.startTime).getTime();
                const curEnd = new Date(fs.endTime).getTime();
                // Kiểm tra giao khoảng thời gian
                return (reqStart <= curEnd && reqEnd >= curStart);
            });

            return conflict || null;
        },

        saveFlashSale: async function (fsData) {
            this._assertServiceAccess('PROMOTIONS', fsData && fsData.id ? 'edit' : 'create');
            await simulateNetworkDelay(150);
            await this.ensurePromotionsLoaded();
            const flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');

            if (!fsData.code || !fsData.code.trim()) {
                throw new Error('Mã Flash Sale không được để trống.');
            }
            if (!fsData.title || !fsData.title.trim()) {
                throw new Error('Tên chương trình Flash Sale không được để trống.');
            }
            if (!fsData.productId) {
                throw new Error('Vui lòng chọn sản phẩm áp dụng Flash Sale.');
            }

            const salePrice = Number(fsData.salePrice);
            if (isNaN(salePrice) || salePrice <= 0) {
                throw new Error('Giá Flash Sale phải lớn hơn 0.');
            }

            const startTime = fsData.startTime;
            const endTime = fsData.endTime;
            if (!startTime || !endTime) {
                throw new Error('Vui lòng chọn thời gian bắt đầu và kết thúc.');
            }
            if (new Date(startTime).getTime() >= new Date(endTime).getTime()) {
                throw new Error('Thời gian bắt đầu phải trước thời gian kết thúc.');
            }

            const cleanCode = fsData.code.trim().toUpperCase();

            if (fsData.id) {
                const idx = flashSales.findIndex(fs => fs.id === Number(fsData.id));
                if (idx === -1) throw new Error('Không tìm thấy chương trình Flash Sale.');

                flashSales[idx] = {
                    ...flashSales[idx],
                    code: cleanCode,
                    title: fsData.title.trim(),
                    productId: Number(fsData.productId),
                    productName: fsData.productName || flashSales[idx].productName,
                    productSku: fsData.productSku || flashSales[idx].productSku,
                    costPrice: Number(fsData.costPrice || flashSales[idx].costPrice || 0),
                    originalPrice: Number(fsData.originalPrice || flashSales[idx].originalPrice || 0),
                    salePrice: salePrice,
                    discountPercent: Number(fsData.discountPercent || 20),
                    stockQuota: Number(fsData.stockQuota || 100),
                    startTime: startTime,
                    endTime: endTime,
                    channels: fsData.channels || ['all'],
                    updatedAt: new Date().toISOString()
                };

                localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
                this.logActivity({
                    action: 'UPDATE_FLASH_SALE',
                    detail: `Cập nhật chương trình Flash Sale "${cleanCode}": ${fsData.title.trim()}`,
                    entityType: 'FLASH_SALE',
                    entityId: fsData.id
                });
                return flashSales[idx];
            } else {
                if (flashSales.some(fs => fs.code === cleanCode)) {
                    throw new Error(`Mã Flash Sale "${cleanCode}" đã tồn tại.`);
                }

                const newId = flashSales.length > 0 ? Math.max(...flashSales.map(fs => fs.id || 0)) + 1 : 1;
                const newFS = {
                    id: newId,
                    code: cleanCode,
                    title: fsData.title.trim(),
                    productId: Number(fsData.productId),
                    productName: fsData.productName || 'Sản phẩm Rêve',
                    productSku: fsData.productSku || `REV-${fsData.productId}`,
                    image: fsData.image || '/assets/images/products/ca-phe/caphe-reve.png',
                    costPrice: Number(fsData.costPrice || 0),
                    originalPrice: Number(fsData.originalPrice || salePrice * 1.25),
                    salePrice: salePrice,
                    discountPercent: Number(fsData.discountPercent || 20),
                    stockQuota: Number(fsData.stockQuota || 100),
                    usedQuota: 0,
                    startTime: startTime,
                    endTime: endTime,
                    channels: fsData.channels || ['all'],
                    branches: ['all'],
                    status: 'UPCOMING',
                    isActive: true,
                    stats: {
                        soldCount: 0,
                        totalRevenue: 0,
                        totalDiscount: 0
                    },
                    createdAt: new Date().toISOString()
                };

                flashSales.unshift(newFS);
                localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
                this.logActivity({
                    action: 'CREATE_FLASH_SALE',
                    detail: `Tạo mới chương trình Flash Sale "${cleanCode}": ${fsData.title.trim()}`,
                    entityType: 'FLASH_SALE',
                    entityId: newId
                });
                return newFS;
            }
        },

        deleteFlashSale: async function (id) {
            this._assertServiceAccess('PROMOTIONS', 'delete');
            await simulateNetworkDelay(120);
            await this.ensurePromotionsLoaded();
            let flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const idx = flashSales.findIndex(fs => fs.id === Number(id));
            if (idx === -1) throw new Error('Không tìm thấy Flash Sale để xóa.');

            const target = flashSales[idx];
            const sold = Number(target.usedQuota || target.soldQty || (target.stats && target.stats.soldCount) || 0);
            if (sold > 0) {
                target.isActive = false;
                target.updatedAt = new Date().toISOString();
                localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
                this.logActivity({
                    action: 'DEACTIVATE_FLASH_SALE',
                    detail: `Ngừng kích hoạt Flash Sale "${target.code}" (đã có ${sold} suất bán, bảo toàn dữ liệu lịch sử)`,
                    entityType: 'FLASH_SALE',
                    entityId: id
                });
                return { ...target, discontinued: true, message: `Flash Sale "${target.code}" đã có lượt bán nên được chuyển sang tạm ngừng thay vì xóa vật lý.` };
            }

            const deleted = flashSales.splice(idx, 1)[0];
            localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
            this.logActivity({
                action: 'DELETE_FLASH_SALE',
                detail: `Xóa chương trình Flash Sale "${deleted.code}"`,
                entityType: 'FLASH_SALE',
                entityId: id
            });
            return deleted;
        },

        toggleFlashSaleStatus: async function (id) {
            this._assertServiceAccess('PROMOTIONS', 'edit');
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();
            const flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const idx = flashSales.findIndex(fs => fs.id === Number(id));
            if (idx === -1) throw new Error('Không tìm thấy Flash Sale.');

            const fs = flashSales[idx];
            const now = Date.now();
            const end = new Date(fs.endTime).getTime();
            const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
            const quota = Number(fs.stockQuota || fs.maxQty || 0);

            if (now > end) {
                throw new Error('Không thể bật/tắt Flash Sale đã kết thúc.');
            }
            if (quota > 0 && sold >= quota) {
                throw new Error('Không thể bật Flash Sale đã hết suất ưu đãi.');
            }

            flashSales[idx].isActive = !flashSales[idx].isActive;
            localStorage.setItem(STORAGE_KEYS.FLASH_SALES, JSON.stringify(flashSales));
            return flashSales[idx];
        },

        getFlashSaleKpiMetrics: function () {
            const flashSales = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const now = new Date().getTime();

            let happeningCount = 0;
            let upcomingCount = 0;
            let totalSold = 0;
            let totalDiscountValue = 0;

            flashSales.forEach(fs => {
                const start = new Date(fs.startTime).getTime();
                const end = new Date(fs.endTime).getTime();
                const sold = Number(fs.usedQuota || fs.soldQty || (fs.stats && fs.stats.soldCount) || 0);
                const quota = Number(fs.stockQuota || fs.maxQty || 0);
                if (now <= end && !(quota > 0 && sold >= quota) && fs.isActive) {
                    if (now >= start) happeningCount++;
                    else upcomingCount++;
                }
                totalSold += sold;
                totalDiscountValue += Number(fs.stats?.totalDiscount || 0);
            });

            return {
                totalProducts: flashSales.length,
                happeningCount,
                upcomingCount,
                totalSold,
                totalDiscountValue
            };
        },

        // --- 6.3. LOYALTY & REWARDS API ---
        getLoyaltyConfig: function () {
            try {
                const stored = localStorage.getItem(STORAGE_KEYS.LOYALTY_CONFIG);
                if (stored) return JSON.parse(stored);
            } catch (e) {}
            return {
                vndPerPoint: 10000,
                enabled: true,
                programName: 'Rêve Rewards — Điểm Giấc Mơ'
            };
        },

        saveLoyaltyConfig: function (cfg) {
            this._assertServiceAccess('PROMOTIONS', 'edit');
            const current = this.getLoyaltyConfig();
            const updated = { ...current, ...cfg };
            localStorage.setItem(STORAGE_KEYS.LOYALTY_CONFIG, JSON.stringify(updated));
            this.logActivity({
                action: 'UPDATE_LOYALTY_CONFIG',
                detail: `Cập nhật cấu hình tích điểm: ${updated.vndPerPoint}đ = 1 điểm, kích hoạt: ${updated.enabled}`,
                entityType: 'LOYALTY'
            });
            return updated;
        },

        getLoyaltyGifts: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();

            let gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                gifts = gifts.filter(g =>
                    (g.name || '').toLowerCase().includes(s) ||
                    (g.description || '').toLowerCase().includes(s)
                );
            }

            if (filters.category && filters.category !== 'all') {
                gifts = gifts.filter(g => g.category === filters.category);
            }

            return gifts;
        },

        saveLoyaltyGift: async function (giftData) {
            this._assertServiceAccess('PROMOTIONS', giftData && giftData.id ? 'edit' : 'create');
            await simulateNetworkDelay(150);
            await this.ensurePromotionsLoaded();
            const gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');

            if (!giftData.name || !giftData.name.trim()) {
                throw new Error('Tên quà tặng không được để trống.');
            }
            const pts = Number(giftData.pointsRequired);
            if (isNaN(pts) || pts <= 0) {
                throw new Error('Số điểm cần đổi phải là số lớn hơn 0.');
            }
            const parsedQuota = (giftData.stockQuota !== undefined && giftData.stockQuota !== null && giftData.stockQuota !== '')
                ? Number(giftData.stockQuota)
                : null;

            if (giftData.id) {
                const idx = gifts.findIndex(g => g.id === giftData.id);
                if (idx === -1) throw new Error('Không tìm thấy quà tặng để cập nhật.');

                gifts[idx] = {
                    ...gifts[idx],
                    name: giftData.name.trim(),
                    productId: giftData.productId ? Number(giftData.productId) : null,
                    sku: giftData.sku !== undefined ? String(giftData.sku || '').trim() : (gifts[idx].sku || ''),
                    category: giftData.category || gifts[idx].category || '',
                    pointsRequired: pts,
                    originalPrice: Number(giftData.originalPrice !== undefined ? giftData.originalPrice : (gifts[idx].originalPrice || 0)),
                    image: giftData.image || gifts[idx].image,
                    stockQuota: parsedQuota,
                    available: giftData.available !== undefined ? Boolean(giftData.available) : true,
                    description: giftData.description !== undefined ? giftData.description : gifts[idx].description
                };

                localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
                this.logActivity({
                    action: 'UPDATE_GIFT',
                    detail: `Cập nhật quà tặng đổi điểm: "${gifts[idx].name}" (${pts} điểm)`,
                    entityType: 'LOYALTY_GIFT',
                    entityId: giftData.id
                });
                return gifts[idx];
            } else {
                const newId = `gift-${Date.now()}`;
                const newGift = {
                    id: newId,
                    name: giftData.name.trim(),
                    productId: giftData.productId ? Number(giftData.productId) : null,
                    sku: String(giftData.sku || '').trim(),
                    category: giftData.category || '',
                    pointsRequired: pts,
                    originalPrice: Number(giftData.originalPrice || 0),
                    image: giftData.image || '/assets/Reve_logo.png',
                    stockQuota: parsedQuota,
                    redeemedCount: 0,
                    available: giftData.available !== undefined ? Boolean(giftData.available) : true,
                    startDate: new Date().toISOString().slice(0, 10),
                    endDate: '2026-12-31',
                    description: giftData.description || ''
                };

                gifts.push(newGift);
                localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
                this.logActivity({
                    action: 'CREATE_GIFT',
                    detail: `Tạo mới quà tặng đổi điểm: "${newGift.name}" (${pts} điểm)`,
                    entityType: 'LOYALTY_GIFT',
                    entityId: newId
                });
                return newGift;
            }
        },

        deleteLoyaltyGift: async function (id) {
            this._assertServiceAccess('PROMOTIONS', 'delete');
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();
            let gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');
            const idx = gifts.findIndex(g => g.id === id);
            if (idx === -1) throw new Error('Không tìm thấy quà tặng.');

            const target = gifts[idx];
            if (Number(target.redeemedCount || 0) > 0) {
                target.available = false;
                localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
                this.logActivity({
                    action: 'PAUSE_GIFT',
                    detail: `Tạm dừng quà tặng "${target.name}" (đã có ${target.redeemedCount} lượt đổi)`,
                    entityType: 'LOYALTY_GIFT',
                    entityId: id
                });
                return { ...target, discontinued: true, message: `Quà tặng "${target.name}" đã phát sinh lượt đổi nên được chuyển sang Tạm dừng thay vì xóa vật lý.` };
            }

            const deleted = gifts.splice(idx, 1)[0];
            localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
            this.logActivity({
                action: 'DELETE_GIFT',
                detail: `Xóa quà tặng "${deleted.name}"`,
                entityType: 'LOYALTY_GIFT',
                entityId: id
            });
            return deleted;
        },

        toggleLoyaltyGiftStatus: async function (id) {
            this._assertServiceAccess('PROMOTIONS', 'edit');
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();
            const gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');
            const idx = gifts.findIndex(g => g.id === id);
            if (idx === -1) throw new Error('Không tìm thấy quà tặng.');

            gifts[idx].available = !gifts[idx].available;
            localStorage.setItem(STORAGE_KEYS.LOYALTY_GIFTS, JSON.stringify(gifts));
            return gifts[idx];
        },

        getLoyaltyTransactions: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensurePromotionsLoaded();

            let txns = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS) || '[]');

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                txns = txns.filter(t =>
                    (t.id || '').toLowerCase().includes(s) ||
                    (t.customerName || '').toLowerCase().includes(s) ||
                    (t.customerCode || '').toLowerCase().includes(s) ||
                    (t.customerPhone || '').includes(s) ||
                    (t.orderCode || '').toLowerCase().includes(s)
                );
            }

            if (filters.txnType && filters.txnType !== 'all') {
                txns = txns.filter(t => t.txnType === filters.txnType);
            }

            if (filters.fromDate) {
                const fromTs = new Date(filters.fromDate + 'T00:00:00').getTime();
                if (!Number.isNaN(fromTs)) {
                    txns = txns.filter(t => new Date(t.createdAt).getTime() >= fromTs);
                }
            }
            if (filters.toDate) {
                const toTs = new Date(filters.toDate + 'T23:59:59.999').getTime();
                if (!Number.isNaN(toTs)) {
                    txns = txns.filter(t => new Date(t.createdAt).getTime() <= toTs);
                }
            }

            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalCount = txns.length;
            const totalPages = Math.ceil(totalCount / pageSize) || 1;
            const startIndex = (page - 1) * pageSize;
            const pagedData = txns.slice(startIndex, startIndex + pageSize);

            return {
                totalCount,
                page,
                pageSize,
                totalPages,
                data: pagedData,
                allFiltered: txns
            };
        },

        getLoyaltyKpiMetrics: function () {
            const gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');
            const txns = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS) || '[]');

            let totalEarned = 0;
            let totalRedeemed = 0;
            txns.forEach(t => {
                if (t.txnType === 'EARN' || (t.txnType === 'ADJUST' && t.pointsDelta > 0)) {
                    totalEarned += t.pointsDelta;
                } else if (t.txnType === 'REDEEM') {
                    totalRedeemed += Math.abs(t.pointsDelta);
                }
            });

            const totalAvailable = Math.max(0, totalEarned - totalRedeemed);

            return {
                totalEarned,
                totalRedeemed,
                totalAvailable,
                totalTransactions: txns.length,
                totalGifts: gifts.length
            };
        },

        // --- 6.4. EXCEL EXPORT (EXCELJS) ---
        exportPromotionsExcel: async function (activeTab = 'vouchers', filterInfo = {}) {
            this._assertServiceAccess('PROMOTIONS', 'export');
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            await this.ensurePromotionsLoaded();
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên', role: 'SUPER_ADMIN' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = exporterName;
            workbook.created = new Date();
            workbook.modified = new Date();

            const pad2 = n => String(n).padStart(2, '0');
            const now = new Date();
            const exportTimeVN = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const fmtDateOnly = (val) => {
                if (!val) return '';
                const d = new Date(val);
                if (Number.isNaN(d.getTime())) return String(val);
                return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
            };
            const fmtDateTime = (val) => {
                if (!val) return '';
                const d = new Date(val);
                if (Number.isNaN(d.getTime())) return String(val);
                return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
            };
            const stripHtmlText = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

            const yyyy = now.getFullYear();
            const mm = pad2(now.getMonth() + 1);
            const dd = pad2(now.getDate());
            const hh = pad2(now.getHours());
            const min = pad2(now.getMinutes());
            const metaLine = `Thời gian xuất: ${exportTimeVN} | Người xuất: ${exporterName}`;

            let fileName = '';

            if (activeTab === 'flashsales') {
                fileName = `REVE_Danh_Sach_FlashSale_${yyyy}-${mm}-${dd}_${hh}${min}.xlsx`;
                const headers = ['STT', 'Mã Flash Sale', 'Tên Chương Trình', 'Sản Phẩm', 'SKU', 'Giá Gốc (đ)', 'Giá Flash Sale (đ)', 'Giảm (%)', 'Đã Bán', 'Hạn Mức', 'Thời Gian Áp Dụng', 'Trạng Thái'];
                const sh = this._initReveExcelSheet(workbook, 'Flash Sale', 'DANH SÁCH CHƯƠNG TRÌNH FLASH SALE', metaLine, headers);

                const fsRes = await this.getFlashSales({ status: 'all' });
                const flashSales = Array.isArray(fsRes?.data) ? fsRes.data : [];
                const statusMap = { HAPPENING: 'Đang diễn ra', UPCOMING: 'Sắp diễn ra', OUT_OF_STOCK: 'Hết suất', ENDED: 'Đã kết thúc', PAUSED: 'Tạm dừng' };

                flashSales.forEach((fs, idx) => {
                    const row = sh.addRow([
                        idx + 1,
                        String(fs.code || ''),
                        String(fs.title || ''),
                        String(fs.productName || ''),
                        String(fs.productSku || ''),
                        Number(fs.originalPrice || 0),
                        Number(fs.salePrice || 0),
                        Number(fs.discountPercent || 0) / 100,
                        Number(fs.usedQuota || fs.stats?.soldCount || 0),
                        Number(fs.stockQuota || 0),
                        `${fmtDateTime(fs.startTime)} - ${fmtDateTime(fs.endTime)}`,
                        statusMap[fs.status] || fs.status || ''
                    ]);
                    row.getCell(2).numFmt = '@';
                    row.getCell(5).numFmt = '@';
                    row.getCell(6).numFmt = '#,##0 "đ"';
                    row.getCell(7).numFmt = '#,##0 "đ"';
                    row.getCell(8).numFmt = '0.0%';
                    row.getCell(9).numFmt = '#,##0';
                    row.getCell(10).numFmt = '#,##0';
                });

                this._finalizeReveExcelSheet(sh, {
                    minWidths: { 1: 6, 2: 18, 3: 30, 4: 24, 5: 16, 6: 15, 7: 16, 8: 11, 9: 11, 10: 11, 11: 32, 12: 16 }
                });
            } else if (activeTab === 'loyalty') {
                fileName = `REVE_Diem_Thuong_Doi_Qua_${yyyy}-${mm}-${dd}_${hh}${min}.xlsx`;

                const headers1 = ['STT', 'Mã Quà', 'Tên Quà Tặng', 'SKU', 'Danh Mục', 'Điểm Cần Đổi', 'Giá Tham Chiếu (đ)', 'Đã Đổi', 'Hạn Mức', 'Trạng Thái', 'Mô Tả'];
                const sh1 = this._initReveExcelSheet(workbook, 'Danh Mục Quà Tặng', 'DANH MỤC QUÀ TẶNG ĐỔI ĐIỂM', metaLine, headers1);

                const gifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_GIFTS) || '[]');
                gifts.forEach((g, idx) => {
                    const stock = g.stockQuota != null ? Number(g.stockQuota) : null;
                    const redeemed = Number(g.redeemedCount || 0);
                    const statusTxt = (stock !== null && stock > 0 && redeemed >= stock)
                        ? 'Hết quà'
                        : (g.available !== false ? 'Mở đổi' : 'Tạm dừng');
                    const r = sh1.addRow([
                        idx + 1,
                        String(g.id || ''),
                        String(g.name || ''),
                        String(g.sku || ''),
                        String(g.category || ''),
                        Number(g.pointsRequired || 0),
                        Number(g.originalPrice || 0),
                        redeemed,
                        stock !== null ? stock : 'Không giới hạn',
                        statusTxt,
                        stripHtmlText(g.description)
                    ]);
                    r.getCell(2).numFmt = '@';
                    r.getCell(4).numFmt = '@';
                    r.getCell(6).numFmt = '#,##0';
                    r.getCell(7).numFmt = '#,##0 "đ"';
                    r.getCell(8).numFmt = '#,##0';
                    if (stock !== null) r.getCell(9).numFmt = '#,##0';
                });
                this._finalizeReveExcelSheet(sh1, {
                    minWidths: { 1: 6, 2: 16, 3: 28, 4: 14, 5: 18, 6: 15, 7: 18, 8: 11, 9: 14, 10: 14, 11: 34 }
                });

                const headers2 = ['STT', 'Mã Giao Dịch', 'Khách Hàng', 'SĐT', 'Thời Gian', 'Loại Giao Dịch', 'Điểm Biến Động', 'Đơn Hàng / Quà Tặng', 'Lý Do / Ghi Chú', 'Người Thực Hiện'];
                const sh2 = this._initReveExcelSheet(workbook, 'Lịch Sử Điểm', 'LỊCH SỬ GIAO DỊCH ĐIỂM THƯỞNG', metaLine, headers2);

                const txns = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS) || '[]');
                const txnTypeMap = { EARN: 'Tích điểm đơn hàng', REDEEM: 'Đổi quà tặng', REFUND: 'Hoàn điểm', ADJUST: 'Điều chỉnh quản trị' };
                txns.forEach((t, idx) => {
                    const r = sh2.addRow([
                        idx + 1,
                        String(t.id || ''),
                        String(t.customerName || ''),
                        String(t.customerPhone || ''),
                        fmtDateTime(t.createdAt),
                        txnTypeMap[t.txnType] || t.txnType || '',
                        Number(t.pointsDelta || 0),
                        String(t.orderCode || t.giftName || ''),
                        String(t.note || ''),
                        String(t.performedBy || 'Hệ thống tự động')
                    ]);
                    r.getCell(2).numFmt = '@';
                    r.getCell(4).numFmt = '@';
                    r.getCell(7).numFmt = '+#,##0;-#,##0;0';
                    r.getCell(8).numFmt = '@';
                });
                this._finalizeReveExcelSheet(sh2, {
                    minWidths: { 1: 6, 2: 18, 3: 22, 4: 15, 5: 18, 6: 20, 7: 16, 8: 22, 9: 32, 10: 22 }
                });
            } else {
                fileName = `REVE_Danh_Sach_Voucher_${yyyy}-${mm}-${dd}_${hh}${min}.xlsx`;
                const headers = ['STT', 'Mã Voucher', 'Tên Chương Trình', 'Loại Ưu Đãi', 'Mức Giảm', 'Giảm Tối Đa (đ)', 'Đơn Tối Thiểu (đ)', 'Đã Dùng', 'Giới Hạn', 'Hiệu Lực', 'Trạng Thái', 'Mô Tả'];
                const sh = this._initReveExcelSheet(workbook, 'Danh Sách Voucher', 'DANH SÁCH MÃ VOUCHER & KHUYẾN MÃI', metaLine, headers);

                const vRes = await this.getPromotions({ page: 1, pageSize: 1000 });
                const vouchers = Array.isArray(vRes?.data) ? vRes.data : [];
                const statusMap = {
                    ACTIVE: 'Đang áp dụng',
                    UPCOMING: 'Sắp áp dụng',
                    DEPLETED: 'Hết lượt',
                    EXPIRED: 'Hết hạn',
                    PAUSED: 'Tạm dừng',
                    DISCONTINUED: 'Ngừng áp dụng',
                    NEEDS_UPDATE: 'Cần cập nhật điều kiện'
                };

                vouchers.forEach((v, idx) => {
                    const dType = v.discountType || 'PERCENT';
                    const isPct = dType === 'PERCENT' || dType === 'PERCENTAGE';
                    const typeLabel = isPct ? 'Giảm %' : ((dType === 'FREESHIP' || dType === 'FREE_SHIPPING') ? 'Miễn phí giao hàng' : 'Giảm tiền mặt');
                    const row = sh.addRow([
                        idx + 1,
                        String(v.code || ''),
                        String(v.name || ''),
                        typeLabel,
                        isPct ? Number(v.discountValue || 0) / 100 : Number(v.discountValue || 0),
                        Number(v.maxDiscount || 0),
                        Number(v.minOrderValue || 0),
                        Number(v.usedCount || 0),
                        v.usageLimit ? Number(v.usageLimit) : 'Không giới hạn',
                        `${fmtDateOnly(v.startDate)} - ${fmtDateOnly(v.endDate)}`,
                        statusMap[v.status] || v.status || '',
                        stripHtmlText(v.description)
                    ]);
                    row.getCell(2).numFmt = '@';
                    row.getCell(5).numFmt = isPct ? '0.0%' : '#,##0 "đ"';
                    row.getCell(6).numFmt = '#,##0 "đ"';
                    row.getCell(7).numFmt = '#,##0 "đ"';
                    row.getCell(8).numFmt = '#,##0';
                    if (v.usageLimit) row.getCell(9).numFmt = '#,##0';
                });

                this._finalizeReveExcelSheet(sh, {
                    minWidths: { 1: 6, 2: 16, 3: 30, 4: 18, 5: 14, 6: 16, 7: 16, 8: 11, 9: 14, 10: 24, 11: 20, 12: 34 }
                });
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            this.logActivity({
                action: 'EXPORT_PROMOTIONS_EXCEL',
                detail: `Xuất file Excel phân hệ khuyến mãi (${activeTab}): ${fileName}`,
                entityType: 'PROMOTION'
            });

            return { success: true, fileName };
        },

        // ========================================================
        // 7. DỊCH VỤ KHO HÀNG 7 TABS (FE-05F)
        // ========================================================

        _OFFICIAL_INV_BRANCHES: [
            { id: 1, code: 'HCM-01', name: 'Rêve Võ Văn Ngân', fullName: 'HCM-01 — Rêve Võ Văn Ngân', marketCode: 'HCM', marketName: 'Thị trường TP. Hồ Chí Minh' },
            { id: 2, code: 'HCM-02', name: 'Rêve Lê Thánh Tôn', fullName: 'HCM-02 — Rêve Lê Thánh Tôn', marketCode: 'HCM', marketName: 'Thị trường TP. Hồ Chí Minh' },
            { id: 3, code: 'HCM-03', name: 'Rêve Phan Văn Trị', fullName: 'HCM-03 — Rêve Phan Văn Trị', marketCode: 'HCM', marketName: 'Thị trường TP. Hồ Chí Minh' },
            { id: 4, code: 'HN-01', name: 'Rêve Xuân Thủy', fullName: 'HN-01 — Rêve Xuân Thủy', marketCode: 'HN', marketName: 'Thị trường Hà Nội' },
            { id: 5, code: 'DN-01', name: 'Rêve Bạch Đằng', fullName: 'DN-01 — Rêve Bạch Đằng', marketCode: 'DN', marketName: 'Thị trường Đà Nẵng' },
            { id: 6, code: 'HN-02', name: 'Rêve Tràng Tiền', fullName: 'HN-02 — Rêve Tràng Tiền', marketCode: 'HN', marketName: 'Thị trường Hà Nội' }
        ],

        getOfficialInventoryBranches: function (scope = {}) {
            const enforced = this._enforceScope({
                marketId: scope.marketId || 'all',
                branchCode: scope.branchCode || 'all'
            });
            return this._OFFICIAL_INV_BRANCHES.filter(b => {
                if (enforced.branchCode && enforced.branchCode !== 'all' && enforced.branchCode !== 'ALL') {
                    return b.code === enforced.branchCode || String(b.id) === String(enforced.branchCode);
                }
                if (enforced.marketId && enforced.marketId !== 'all' && enforced.marketId !== 'ALL') {
                    return b.marketCode === enforced.marketId;
                }
                return true;
            });
        },

        _resolveInventoryScope: function (filters = {}, action = 'view') {
            if (this.getCurrentAdmin()) {
                this._assertServiceAccess('INVENTORY', action);
            }
            const reqBranchObj = (filters.branchId && filters.branchId !== 'all')
                ? this._OFFICIAL_INV_BRANCHES.find(b => Number(b.id) === Number(filters.branchId) || b.code === String(filters.branchId))
                : null;
            const enforced = this._enforceScope({
                marketId: filters.marketId || 'all',
                branchCode: (filters.branchCode && filters.branchCode !== 'all')
                    ? filters.branchCode
                    : (reqBranchObj ? reqBranchObj.code : 'all')
            });

            let allowedBranches = this._OFFICIAL_INV_BRANCHES.filter(b => {
                if (enforced.branchCode && enforced.branchCode !== 'all' && enforced.branchCode !== 'ALL') {
                    return b.code === enforced.branchCode || String(b.id) === String(enforced.branchCode);
                }
                if (enforced.marketId && enforced.marketId !== 'all' && enforced.marketId !== 'ALL') {
                    return b.marketCode === enforced.marketId;
                }
                return true;
            });

            if (filters.branchId && filters.branchId !== 'all') {
                const reqId = Number(filters.branchId);
                allowedBranches = allowedBranches.filter(b => b.id === reqId || b.code === String(filters.branchId));
            }

            return {
                enforced,
                allowedBranchIds: new Set(allowedBranches.map(b => b.id)),
                allowedBranchCodes: new Set(allowedBranches.map(b => b.code)),
                isUnfiltered: (!enforced.marketId || enforced.marketId === 'all' || enforced.marketId === 'ALL')
                    && (!enforced.branchCode || enforced.branchCode === 'all' || enforced.branchCode === 'ALL')
                    && (!filters.branchId || filters.branchId === 'all')
            };
        },

        ensureInventoryLoaded: async function () {
            await ensureSyncedDataCacheVersion();
            let branchInv = null;
            let poOrders = null;
            let transfers = null;
            let audits = null;
            let batches = null;
            let recipes = null;

            try {
                branchInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || 'null');
                poOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || 'null');
                transfers = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_TRANSFERS) || 'null');
                audits = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_AUDITS) || 'null');
                batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || 'null');
                recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || 'null');
            } catch (e) {
                console.warn('Lỗi đọc kho từ localStorage, sẽ nạp lại từ master JSON');
            }

            const invMasterVersion = 'fe05f1_v2';
            const needsVersionSync = localStorage.getItem('reve_inv_master_version') !== invMasterVersion;

            if (needsVersionSync ||
                !branchInv || !Array.isArray(branchInv) || branchInv.length === 0 ||
                !poOrders || !Array.isArray(poOrders) || poOrders.length === 0 ||
                !batches || !Array.isArray(batches) || batches.length === 0 ||
                !recipes || !Array.isArray(recipes) || recipes.length === 0) {
                
                try {
                    let masterData = null;
                    const res = await fetch('/admin/data/inventory_master.json', { cache: 'no-store' });
                    if (res.ok) {
                        masterData = await res.json();
                    } else {
                        const res2 = await fetch('data/inventory_master.json', { cache: 'no-store' });
                        if (res2.ok) masterData = await res2.json();
                    }

                    if (masterData) {
                        const safeStore = (key, val) => {
                            try {
                                if (localStorage.getItem(key) !== null) return;
                                localStorage.setItem(key, JSON.stringify(val));
                            } catch (e) {
                                console.warn('localStorage quota fallback for', key);
                            }
                        };
                        this._invMasterMemory = masterData;
                        if (masterData.branch_inventory && Array.isArray(masterData.branch_inventory)) {
                            safeStore(STORAGE_KEYS.INVENTORY_BRANCH, masterData.branch_inventory);
                        }
                        if (masterData.purchase_orders && Array.isArray(masterData.purchase_orders)) {
                            safeStore(STORAGE_KEYS.PURCHASE_ORDERS, masterData.purchase_orders);
                        }
                        if (masterData.stock_transfers && Array.isArray(masterData.stock_transfers)) {
                            safeStore(STORAGE_KEYS.STOCK_TRANSFERS, masterData.stock_transfers);
                        }
                        if (masterData.stock_audits && Array.isArray(masterData.stock_audits)) {
                            safeStore(STORAGE_KEYS.STOCK_AUDITS, masterData.stock_audits);
                        }
                        if (masterData.batches && Array.isArray(masterData.batches)) {
                            safeStore(STORAGE_KEYS.INVENTORY_BATCHES, masterData.batches);
                        }
                        if (masterData.recipes && Array.isArray(masterData.recipes)) {
                            safeStore(STORAGE_KEYS.RECIPES, masterData.recipes);
                        }
                        try { localStorage.setItem('reve_inv_master_version', invMasterVersion); } catch {}
                    }
                } catch (err) {
                    console.error('Không thể nạp inventory_master.json:', err);
                }
            }

            // Đồng bộ dữ liệu tương thích ngược cho bảng cũ
            if (!localStorage.getItem(STORAGE_KEYS.INVENTORY)) {
                const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
                const hcm01Inv = bInv.filter(i => i.branch_id === 1);
                localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(hcm01Inv.length > 0 ? hcm01Inv : bInv.slice(0, 23)));
            }
        },

        // --- 7.1. TAB 1: TỒN KHO & CẢNH BÁO ---
        getInventory: async function (filters = {}) {
            await simulateNetworkDelay(120);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            if (items.length === 0) {
                items = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');
            }

            // Lọc theo giao của quyền RBAC, thị trường Header, chi nhánh Header và bộ lọc chi nhánh tab
            if (!scopeInfo.isUnfiltered) {
                items = items.filter(i => scopeInfo.allowedBranchIds.has(Number(i.branch_id)));
            }

            // Tính KPI trên tập dữ liệu cùng phạm vi (trước khi lọc tìm kiếm/trạng thái)
            const uniqueItemCodes = new Set(items.map(i => i.item_code || i.sku || i.inventory_item_id));
            const totalItemsCount = uniqueItemCodes.size;
            const totalRowsCount = items.length;
            let safeCount = 0;
            let lowCount = 0;
            let outCount = 0;
            let totalValue = 0;

            items.forEach(i => {
                const onHand = Number(i.on_hand_qty !== undefined ? i.on_hand_qty : i.stockQuantity || 0);
                const qty = Number(i.available_qty !== undefined ? i.available_qty : onHand);
                const min = i.min_stock_threshold !== undefined && i.min_stock_threshold !== null ? Number(i.min_stock_threshold) : null;
                const cost = Number(i.moving_avg_cost || i.costPrice || 0);
                totalValue += Math.round(onHand * cost);
                if (qty <= 0) outCount++;
                else if (min !== null && qty <= min) lowCount++;
                else safeCount++;
            });

            // Đếm lô cận hạn / hết hạn cùng phạm vi chi nhánh
            let batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
            if (!scopeInfo.isUnfiltered) {
                batches = batches.filter(b => scopeInfo.allowedBranchIds.has(Number(b.branch_id)));
            }
            const expiringCount = batches.filter(b => Number(b.remaining_qty ?? b.qty_remaining ?? 0) > 0 && (b.expiry_status === 'EXPIRED' || b.expiry_status === 'NEAR_EXPIRY')).length;

            // 1. Tìm kiếm (mã SKU, tên vật tư, nhà cung cấp)
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                items = items.filter(i =>
                    (i.name || i.item_name || '').toLowerCase().includes(s) ||
                    (i.sku || i.item_code || '').toLowerCase().includes(s) ||
                    (i.supplier || i.supplier_name || '').toLowerCase().includes(s)
                );
            }

            // 2. Lọc theo phân loại vật tư
            if (filters.type && filters.type !== 'all') {
                items = items.filter(i => {
                    const t = i.item_type || i.type || '';
                    if (filters.type === 'RAW_MATERIAL') return t === 'RAW_MATERIAL' || t === 'MATERIAL';
                    if (filters.type === 'PACKAGING') return t === 'PACKAGING';
                    if (filters.type === 'MERCHANDISE') return t === 'MERCHANDISE' || t === 'RETAIL_PRODUCT';
                    return t === filters.type;
                });
            }

            // 3. Lọc theo tình trạng tồn kho
            if (filters.status && filters.status !== 'all') {
                items = items.filter(i => {
                    const qty = Number(i.available_qty !== undefined ? i.available_qty : i.stockQuantity || 0);
                    const min = i.min_stock_threshold !== undefined && i.min_stock_threshold !== null ? Number(i.min_stock_threshold) : null;
                    if (filters.status === 'OUT_OF_STOCK') return qty <= 0;
                    if (filters.status === 'LOW_STOCK') return qty > 0 && min !== null && qty <= min;
                    if (filters.status === 'IN_STOCK') return qty > 0 && (min === null || qty > min);
                    return true;
                });
            }

            const total = items.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginatedData = items.slice(start, start + pageSize);

            return {
                data: paginatedData,
                allFiltered: items,
                total,
                page,
                pageSize,
                totalPages,
                totalItems: totalItemsCount,
                totalRows: totalRowsCount,
                totalValue,
                safeCount,
                lowCount,
                lowStockCount: lowCount + outCount,
                outCount,
                expiringCount
            };
        },

        adjustStock: async function (movementPayload) {
            await simulateNetworkDelay(200);
            await this.ensureInventoryLoaded();
            const targetBranchId = Number(movementPayload.branchId) || 1;
            const action = movementPayload.type === 'STOCK_IN' ? 'create' : 'edit';
            const scopeInfo = this._resolveInventoryScope({ branchId: targetBranchId, marketId: movementPayload.marketId, branchCode: movementPayload.branchCode }, action);
            if (!scopeInfo.allowedBranchIds.has(targetBranchId)) {
                throw new Error('403 Forbidden: Không có quyền thao tác kho tại chi nhánh này.');
            }

            let branchInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            let legacyInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY) || '[]');
            let movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');

            const { sku, delta, type, reason } = movementPayload;
            const changeAmount = Number(delta);
            if (!Number.isFinite(changeAmount) || changeAmount <= 0) {
                throw new Error('Số lượng nhập/xuất phải lớn hơn 0.');
            }

            // Tìm mặt hàng trong branchInv đúng chi nhánh
            const itemIndex = branchInv.findIndex(i => (i.item_code === sku || i.sku === sku) && Number(i.branch_id) === targetBranchId);
            if (itemIndex === -1) {
                throw new Error(`Không tìm thấy nguyên vật liệu SKU "${sku}" tại chi nhánh đã chọn.`);
            }

            const currentItem = branchInv[itemIndex];
            const onHandQty = Number(currentItem.on_hand_qty !== undefined ? currentItem.on_hand_qty : currentItem.stockQuantity || 0);
            const availQty = Number(currentItem.available_qty !== undefined ? currentItem.available_qty : onHandQty);

            if (type !== 'STOCK_IN' && changeAmount > availQty) {
                throw new Error(`Không được xuất vượt quá tồn khả dụng (Khả dụng: ${availQty} ${currentItem.base_unit || currentItem.unit}).`);
            }

            const newOnHand = type === 'STOCK_IN' ? onHandQty + changeAmount : onHandQty - changeAmount;
            const newAvail = type === 'STOCK_IN' ? availQty + changeAmount : availQty - changeAmount;

            const updatedOnHand = Math.round(newOnHand * 1000) / 1000;
            const updatedAvail = Math.round(newAvail * 1000) / 1000;
            currentItem.on_hand_qty = updatedOnHand;
            currentItem.available_qty = updatedAvail;
            const min = Number(currentItem.min_stock_threshold || currentItem.minThreshold || 10);
            currentItem.stock_status = updatedAvail <= 0 ? 'OUT_OF_STOCK' : (updatedAvail <= min ? 'LOW_STOCK' : 'IN_STOCK');

            const legIdx = legacyInv.findIndex(i => i.sku === sku || i.item_code === sku);
            if (legIdx !== -1 && targetBranchId === 1) {
                legacyInv[legIdx].stockQuantity = updatedAvail;
                legacyInv[legIdx].status = currentItem.stock_status;
            }

            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Admin' };
            const branchObj = this._OFFICIAL_INV_BRANCHES.find(b => b.id === targetBranchId);
            const branchName = branchObj ? branchObj.fullName : (currentItem.branch_name || 'Chi nhánh ' + targetBranchId);
            const unitCost = Number(currentItem.moving_avg_cost || currentItem.costPrice || 0);
            const movementRecord = {
                id: 'MOV-' + Math.floor(10000 + Math.random() * 90000),
                sku: currentItem.item_code || currentItem.sku || sku,
                name: currentItem.item_name || currentItem.name,
                branchId: targetBranchId,
                branchName: branchName,
                type: type,
                typeName: type === 'STOCK_IN' ? 'Nhập kho' : 'Xuất kho',
                delta: type === 'STOCK_IN' ? changeAmount : -changeAmount,
                unit: currentItem.base_unit || currentItem.unit || 'đơn vị',
                balanceAfter: updatedAvail,
                unitCost: unitCost,
                costPrice: unitCost,
                reason: (reason || '').trim() || (type === 'STOCK_IN' ? 'Nhập bổ sung kho hàng' : 'Xuất phục vụ quầy pha chế'),
                performedBy: currentAdmin.fullName || 'Quản trị viên',
                createdAt: new Date().toISOString()
            };

            movements.unshift(movementRecord);
            localStorage.setItem(STORAGE_KEYS.INVENTORY_BRANCH, JSON.stringify(branchInv));
            localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(legacyInv));
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return {
                updatedItem: {
                    name: currentItem.item_name || currentItem.name,
                    stockQuantity: updatedAvail,
                    unit: currentItem.base_unit || currentItem.unit || 'đơn vị'
                },
                movementRecord
            };
        },

        // --- 7.2. TAB 2: NHẬP KHO (PURCHASE ORDERS) ---
        getPurchaseOrders: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            if (!scopeInfo.isUnfiltered) {
                orders = orders.filter(o => scopeInfo.allowedBranchIds.has(Number(o.branch_id)));
            }

            // KPI theo đúng dữ liệu & phạm vi
            const totalOrders = orders.length;
            const completedOrders = orders.filter(o => o.status === 'RECEIVED' || o.status === 'COMPLETED').length;
            const totalAmount = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
            const totalSuppliers = new Set(orders.map(o => o.supplier_id || o.supplier_name).filter(Boolean)).size;

            // 2. Lọc nhà cung cấp
            if (filters.supplierId && filters.supplierId !== 'all') {
                const sId = Number(filters.supplierId);
                orders = orders.filter(o => Number(o.supplier_id) === sId || (filters.supplierName && o.supplier_name === filters.supplierName));
            }

            // 3. Lọc trạng thái
            if (filters.status && filters.status !== 'all') {
                orders = orders.filter(o => {
                    if (filters.status === 'RECEIVED' || filters.status === 'COMPLETED') {
                        return o.status === 'RECEIVED' || o.status === 'COMPLETED';
                    }
                    return o.status === filters.status;
                });
            }

            // 4. Tìm kiếm (mã PO, ghi chú, NCC)
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                orders = orders.filter(o =>
                    (o.po_code || '').toLowerCase().includes(s) ||
                    (o.supplier_name || '').toLowerCase().includes(s) ||
                    (o.branch_name || '').toLowerCase().includes(s) ||
                    (o.note || '').toLowerCase().includes(s)
                );
            }

            const total = orders.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = orders.slice(start, start + pageSize);

            return {
                data: paginated,
                allFiltered: orders,
                total,
                page,
                pageSize,
                totalPages,
                totalOrders,
                completedOrders,
                totalAmount,
                totalSuppliers
            };
        },

        getPurchaseOrderDetail: async function (id, scope = {}) {
            await simulateNetworkDelay(80);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(scope, 'view');

            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');
            const po = orders.find(o => Number(o.id) === Number(id) || o.po_code === String(id));
            if (!po) throw new Error('Không tìm thấy phiếu nhập kho.');
            if (!scopeInfo.isUnfiltered && !scopeInfo.allowedBranchIds.has(Number(po.branch_id))) {
                throw new Error('403 Forbidden: Không có quyền xem phiếu nhập ngoài phạm vi chi nhánh.');
            }

            // Truy xuất dòng chi tiết thực tế từ po.items hoặc đối chiếu batches/branch_inventory cùng phiếu & chi nhánh (không dùng mảng giả cố định MAT-CF-01)
            let items = Array.isArray(po.items) ? po.items : [];
            if (items.length === 0) {
                const batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
                const matchedBatches = batches.filter(b =>
                    (b.po_code && b.po_code === po.po_code) ||
                    (Number(b.branch_id) === Number(po.branch_id) && po.received_at && String(b.received_at || '').slice(0, 10) === String(po.received_at).slice(0, 10))
                );
                if (matchedBatches.length > 0) {
                    items = matchedBatches.map(b => {
                        const qty = Number(b.initial_qty ?? b.quantity ?? b.remaining_qty ?? 0);
                        const price = Number(b.import_unit_cost ?? b.unit_cost ?? 0);
                        return {
                            sku: b.item_code || '-',
                            name: b.item_name || '-',
                            unit: b.base_unit || 'đơn vị',
                            qty,
                            price,
                            total: Math.round(qty * price),
                            batchCode: b.batch_code || '-',
                            expiryDate: b.expired_at || b.expiry_date || null
                        };
                    });
                }
            }

            return {
                po,
                items
            };
        },

        // --- 7.3. TAB 3: XUẤT KHO & HAO HỤT ---
        getStockMovements: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');
            const isOutbound = (m) => {
                const t = String(m.type || '').toUpperCase();
                return t === 'STOCK_OUT' || t === 'SALE_EXPORT' || t === 'WASTE' || t === 'TRANSFER_OUT' || (Number(m.delta) < 0 && t !== 'STOCK_IN');
            };

            // Nếu chưa có giao dịch xuất kho hợp lệ, nạp bộ dữ liệu xuất kho mẫu chuẩn
            if (movements.filter(isOutbound).length === 0) {
                const sampleMovements = [
                    { id: 'MOV-1001', sku: 'RAW-COF-ROB', name: 'Cà phê hạt Robusta Buôn Ma Thuột (kg)', branchId: 1, branchName: 'HCM-01 — Rêve Võ Văn Ngân', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -5.0, unit: 'kg', unitCost: 145000, balanceAfter: 43.5, reason: 'Xuất phục vụ quầy pha chế ca sáng', performedBy: 'Nguyễn Văn Minh', createdAt: '2026-11-29T08:15:00+07:00' },
                    { id: 'MOV-1002', sku: 'RAW-DAI-MILK', name: 'Sữa tươi thanh trùng Dalat Milk (lít)', branchId: 1, branchName: 'HCM-01 — Rêve Võ Văn Ngân', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -12.0, unit: 'lít', unitCost: 34000, balanceAfter: 28.0, reason: 'Xuất phục vụ quầy bar pha chế', performedBy: 'Trần Thị Mai', createdAt: '2026-11-29T09:30:00+07:00' },
                    { id: 'MOV-1003', sku: 'RAW-MAT-UJI', name: 'Bột Matcha Uji Thượng Hạng (kg)', branchId: 2, branchName: 'HCM-02 — Rêve Lê Thánh Tôn', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -1.0, unit: 'kg', unitCost: 1200000, balanceAfter: 8.5, reason: 'Xuất pha chế dòng Matcha Series', performedBy: 'Lê Hoàng Long', createdAt: '2026-11-29T10:00:00+07:00' },
                    { id: 'MOV-1004', sku: 'PKG-CUP-16OZ', name: 'Ly nhựa PP Rêve 16oz (cái)', branchId: 3, branchName: 'HCM-03 — Rêve Phan Văn Trị', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -200, unit: 'cái', unitCost: 850, balanceAfter: 850, reason: 'Xuất đóng gói quầy mang về', performedBy: 'Phạm Thu Hằng', createdAt: '2026-11-29T11:20:00+07:00' },
                    { id: 'MOV-1005', sku: 'RAW-DAI-COND', name: 'Sữa đặc có đường (lon)', branchId: 4, branchName: 'HN-01 — Rêve Xuân Thủy', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -6, unit: 'lon', unitCost: 22000, balanceAfter: 34, reason: 'Xuất pha chế cà phê sữa', performedBy: 'Vũ Đức Anh', createdAt: '2026-11-28T14:10:00+07:00' },
                    { id: 'MOV-1006', sku: 'RAW-COF-ARA', name: 'Cà phê hạt Arabica Cầu Đất (kg)', branchId: 5, branchName: 'DN-01 — Rêve Bạch Đằng', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -4.0, unit: 'kg', unitCost: 280000, balanceAfter: 26.0, reason: 'Xuất pha chế Cold Brew & Espresso', performedBy: 'Đỗ Quốc Uyên', createdAt: '2026-11-28T15:45:00+07:00' },
                    { id: 'MOV-1007', sku: 'RAW-DAI-MILK', name: 'Sữa tươi thanh trùng Dalat Milk (lít)', branchId: 1, branchName: 'HCM-01 — Rêve Võ Văn Ngân', type: 'WASTE', typeName: 'Xuất hủy', delta: -2.0, unit: 'lít', unitCost: 34000, balanceAfter: 26.0, reason: 'Xuất hủy do rơi vỡ trong ca vận hành', performedBy: 'Trần Văn Kho', createdAt: '2026-11-28T16:20:00+07:00' },
                    { id: 'MOV-1008', sku: 'PKG-STRAW', name: 'Ống hút bã mía sinh học (cái)', branchId: 6, branchName: 'HN-02 — Rêve Tràng Tiền', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -300, unit: 'cái', unitCost: 220, balanceAfter: 1200, reason: 'Xuất phục vụ khách dùng tại chỗ & mang về', performedBy: 'Lý Phương Mai', createdAt: '2026-11-27T10:15:00+07:00' },
                    { id: 'MOV-1009', sku: 'RAW-TEA-GRN', name: 'Trà Xanh Cổ Thụ Hà Giang (kg)', branchId: 1, branchName: 'HCM-01 — Rêve Võ Văn Ngân', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -3.0, unit: 'kg', unitCost: 320000, balanceAfter: 18.0, reason: 'Nấu cốt trà sữa mẻ mới', performedBy: 'Nguyễn Văn Minh', createdAt: '2026-11-27T13:40:00+07:00' },
                    { id: 'MOV-1010', sku: 'BAK-CR-01', name: 'Bánh Croissant Bơ Pháp (cái)', branchId: 2, branchName: 'HCM-02 — Rêve Lê Thánh Tôn', type: 'SALE_EXPORT', typeName: 'Xuất bán hàng', delta: -15, unit: 'cái', unitCost: 14000, balanceAfter: 25, reason: 'Xuất bán combo Parisian Breakfast', performedBy: 'Lê Hoàng Long', createdAt: '2026-11-27T16:00:00+07:00' },
                    { id: 'MOV-1011', sku: 'RAW-SYR-VAN', name: 'Siro Vani Pháp 1883 (chai)', branchId: 4, branchName: 'HN-01 — Rêve Xuân Thủy', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -1, unit: 'chai', unitCost: 185000, balanceAfter: 11, reason: 'Xuất pha chế đồ uống Caramel Macchiato', performedBy: 'Phạm Thu Hằng', createdAt: '2026-11-26T14:30:00+07:00' },
                    { id: 'MOV-1012', sku: 'RAW-TEA-OOL', name: 'Trà Ô Long Bảo Lộc (kg)', branchId: 1, branchName: 'HCM-01 — Rêve Võ Văn Ngân', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -2.0, unit: 'kg', unitCost: 260000, balanceAfter: 14.0, reason: 'Xuất pha chế Ô Long Sen Vàng', performedBy: 'Trần Thị Mai', createdAt: '2026-11-26T17:15:00+07:00' },
                    { id: 'MOV-1013', sku: 'PKG-BAG-01', name: 'Túi giấy kraft mang về 1 ly (cái)', branchId: 6, branchName: 'HN-02 — Rêve Tràng Tiền', type: 'SALE_EXPORT', typeName: 'Xuất bán hàng', delta: -150, unit: 'cái', unitCost: 900, balanceAfter: 450, reason: 'Xuất đóng gói đơn giao hàng', performedBy: 'Vũ Đức Anh', createdAt: '2026-11-25T11:00:00+07:00' },
                    { id: 'MOV-1014', sku: 'RAW-ICE-01', name: 'Đá viên tinh khiết chuyên dụng (kg)', branchId: 5, branchName: 'DN-01 — Rêve Bạch Đằng', type: 'STOCK_OUT', typeName: 'Xuất kho', delta: -50, unit: 'kg', unitCost: 2000, balanceAfter: 200, reason: 'Xuất phục vụ máy làm mát & quầy bar', performedBy: 'Đỗ Quốc Uyên', createdAt: '2026-11-25T15:20:00+07:00' },
                    { id: 'MOV-1015', sku: 'RAW-DAI-MILK', name: 'Sữa tươi thanh trùng Dalat Milk (lít)', branchId: 3, branchName: 'HCM-03 — Rêve Phan Văn Trị', type: 'WASTE', typeName: 'Xuất hủy', delta: -1.0, unit: 'lít', unitCost: 34000, balanceAfter: 22.0, reason: 'Xuất hủy mẫu kiểm định quá hạn', performedBy: 'Lý Phương Mai', createdAt: '2026-11-24T09:10:00+07:00' }
                ];
                movements = [...movements, ...sampleMovements];
                localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));
            }

            // Chỉ giữ giao dịch xuất kho hợp lệ (không biến giao dịch nhập thành xuất)
            let scoped = movements.filter(isOutbound);
            if (!scopeInfo.isUnfiltered) {
                scoped = scoped.filter(m => {
                    if (m.branchId != null && scopeInfo.allowedBranchIds.has(Number(m.branchId))) return true;
                    const bName = String(m.branchName || '');
                    return Array.from(scopeInfo.allowedBranchCodes).some(code => bName.includes(code));
                });
            }

            const totalCount = scoped.length;
            const isWasteRow = (m) => {
                if (m.type === 'WASTE') return true;
                const r = (m.reason || '').toLowerCase();
                return r.includes('hủy') || r.includes('rơi vỡ') || r.includes('hỏng') || r.includes('hao hụt');
            };
            const wasteCount = scoped.filter(isWasteRow).length;
            const barCount = scoped.filter(m => !isWasteRow(m)).length;
            const totalCost = scoped.reduce((sum, m) => {
                const uc = Number(m.unitCost ?? m.costPrice ?? 0);
                return sum + Math.round(Math.abs(Number(m.delta || 0)) * uc);
            }, 0);

            let filtered = [...scoped];

            if (filters.reason && filters.reason !== 'all') {
                if (filters.reason === 'BAR_USAGE') {
                    filtered = filtered.filter(m => !isWasteRow(m) && ((m.reason || '').toLowerCase().includes('pha chế') || (m.reason || '').toLowerCase().includes('quầy bar') || m.type === 'STOCK_OUT'));
                } else if (filters.reason === 'WASTE_DAMAGE') {
                    filtered = filtered.filter(isWasteRow);
                } else if (filters.reason === 'SALE_EXPORT') {
                    filtered = filtered.filter(m => m.type === 'SALE_EXPORT');
                }
            }

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                filtered = filtered.filter(m =>
                    (m.name || '').toLowerCase().includes(s) ||
                    (m.sku || '').toLowerCase().includes(s) ||
                    (m.reason || '').toLowerCase().includes(s) ||
                    (m.id || '').toLowerCase().includes(s)
                );
            }

            const total = filtered.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = filtered.slice(start, start + pageSize);

            return {
                data: paginated,
                allFiltered: filtered,
                total,
                page,
                pageSize,
                totalPages,
                totalCount,
                barCount,
                wasteCount,
                totalCost
            };
        },

        // --- 7.4. TAB 4: ĐIỀU CHUYỂN KHO LIÊN CHI NHÁNH ---
        getStockTransfers: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let transfers = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_TRANSFERS) || '[]');
            if (!scopeInfo.isUnfiltered) {
                // Đối với điều chuyển liên thị trường, hiển thị lệnh liên quan đến chi nhánh gửi hoặc chi nhánh nhận thuộc phạm vi
                transfers = transfers.filter(t =>
                    scopeInfo.allowedBranchIds.has(Number(t.from_branch_id)) ||
                    scopeInfo.allowedBranchIds.has(Number(t.to_branch_id))
                );
            }

            const isReconRow = (t) => Boolean(t.needs_reconciliation) || !this._OFFICIAL_INV_BRANCHES.some(b => b.id === Number(t.to_branch_id));
            const totalTransfers = transfers.length;
            const inTransitCount = transfers.filter(t => t.status === 'IN_TRANSIT').length;
            const completedCount = transfers.filter(t => t.status === 'COMPLETED').length;
            const pendingCount = transfers.filter(t => t.status === 'PENDING' && !isReconRow(t)).length;

            if (filters.status && filters.status !== 'all') {
                transfers = transfers.filter(t => t.status === filters.status);
            }

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                transfers = transfers.filter(t =>
                    (t.transfer_code || '').toLowerCase().includes(s) ||
                    (t.item_name || '').toLowerCase().includes(s) ||
                    (t.from_branch_name || '').toLowerCase().includes(s) ||
                    (t.to_branch_name || '').toLowerCase().includes(s)
                );
            }

            const total = transfers.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = transfers.slice(start, start + pageSize);

            return {
                data: paginated,
                allFiltered: transfers,
                total,
                page,
                pageSize,
                totalPages,
                totalTransfers,
                inTransitCount,
                completedCount,
                pendingCount
            };
        },

        createStockTransfer: async function (payload) {
            await simulateNetworkDelay(150);
            await this.ensureInventoryLoaded();

            const fromId = Number(payload.fromBranchId);
            const toId = Number(payload.toBranchId);
            if (!fromId || !toId) throw new Error('Vui lòng chọn đầy đủ chi nhánh gửi và chi nhánh nhận.');
            if (fromId === toId) throw new Error('Không thể điều chuyển đến chính chi nhánh gửi.');
            const fromBr = this._OFFICIAL_INV_BRANCHES.find(b => b.id === fromId);
            const toBr = this._OFFICIAL_INV_BRANCHES.find(b => b.id === toId);
            if (!fromBr || !toBr) throw new Error('Chi nhánh gửi hoặc nhận không thuộc danh mục 6 chi nhánh hợp lệ.');

            const scopeInfo = this._resolveInventoryScope({ branchId: fromId, marketId: payload.marketId, branchCode: payload.branchCode }, 'create');
            if (!scopeInfo.allowedBranchIds.has(fromId)) {
                throw new Error('403 Forbidden: Không có quyền tạo lệnh xuất điều chuyển từ chi nhánh này.');
            }

            const qty = Number(payload.qty);
            if (!Number.isFinite(qty) || qty <= 0) throw new Error('Số lượng điều chuyển phải lớn hơn 0.');

            const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const srcIdx = bInv.findIndex(i => Number(i.branch_id) === fromId && (i.item_code === payload.itemCode || i.sku === payload.itemCode));
            if (srcIdx === -1) throw new Error('Không tìm thấy vật tư tại chi nhánh gửi.');

            const avail = Number(bInv[srcIdx].available_qty !== undefined ? bInv[srcIdx].available_qty : bInv[srcIdx].on_hand_qty || 0);
            if (qty > avail) {
                throw new Error(`Số lượng điều chuyển vượt quá tồn khả dụng tại ${fromBr.code} (Khả dụng: ${avail} ${bInv[srcIdx].base_unit || ''}).`);
            }

            // Trừ tồn kho nguồn khi xuất kho điều chuyển
            bInv[srcIdx].on_hand_qty = Math.round((Number(bInv[srcIdx].on_hand_qty || 0) - qty) * 1000) / 1000;
            bInv[srcIdx].available_qty = Math.round((avail - qty) * 1000) / 1000;
            localStorage.setItem(STORAGE_KEYS.INVENTORY_BRANCH, JSON.stringify(bInv));

            const transfers = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_TRANSFERS) || '[]');
            const newTransfer = {
                id: (transfers.reduce((mx, t) => Math.max(mx, Number(t.id || 0)), 0)) + 1,
                transfer_code: 'TRF-' + new Date().getFullYear() + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(transfers.length + 1).padStart(3, '0'),
                from_branch_id: fromId,
                from_branch_name: `${fromBr.name} (${fromBr.code})`,
                to_branch_id: toId,
                to_branch_name: `${toBr.name} (${toBr.code})`,
                item_name: payload.itemName,
                item_code: payload.itemCode || 'SKU-TRF',
                qty,
                unit: payload.unit || bInv[srcIdx].base_unit || 'đơn vị',
                status: 'IN_TRANSIT',
                shipped_at: new Date().toISOString(),
                received_at: null,
                note: payload.reason || 'Điều chuyển hàng giữa chi nhánh'
            };

            transfers.unshift(newTransfer);
            localStorage.setItem(STORAGE_KEYS.STOCK_TRANSFERS, JSON.stringify(transfers));

            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            movements.unshift({
                id: 'MOV-' + Math.floor(10000 + Math.random() * 90000),
                sku: newTransfer.item_code,
                name: newTransfer.item_name,
                branchId: fromId,
                branchName: fromBr.fullName,
                type: 'TRANSFER_OUT',
                typeName: 'Xuất điều chuyển',
                delta: -qty,
                unit: newTransfer.unit,
                balanceAfter: bInv[srcIdx].available_qty,
                unitCost: Number(bInv[srcIdx].moving_avg_cost || 0),
                reason: `Xuất điều chuyển sang ${toBr.fullName} (${newTransfer.transfer_code})`,
                performedBy: currentAdmin.fullName || 'Quản trị viên',
                createdAt: new Date().toISOString()
            });
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return newTransfer;
        },

        // --- 7.5. TAB 5: KIỂM KÊ KHO ĐỊNH KỲ ---
        getStockAudits: async function (filters = {}) {
            await simulateNetworkDelay(80);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let audits = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_AUDITS) || '[]');
            if (!scopeInfo.isUnfiltered) {
                audits = audits.filter(a => scopeInfo.allowedBranchIds.has(Number(a.branch_id)));
            }

            const totalAudits = audits.length;
            const perfectCount = audits.filter(a => Number(a.diff_items) === 0).length;
            const diffCount = audits.filter(a => Number(a.diff_items) > 0).length;
            const netDiffAmount = audits.reduce((sum, a) => sum + Number(a.net_diff_amount || 0), 0);

            if (filters.status && filters.status !== 'all') {
                audits = audits.filter(a => a.status === filters.status);
            }
            if (filters.fromDate) {
                const fTs = new Date(filters.fromDate + 'T00:00:00').getTime();
                if (!Number.isNaN(fTs)) audits = audits.filter(a => new Date(a.audit_date).getTime() >= fTs);
            }
            if (filters.toDate) {
                const tTs = new Date(filters.toDate + 'T23:59:59.999').getTime();
                if (!Number.isNaN(tTs)) audits = audits.filter(a => new Date(a.audit_date).getTime() <= tTs);
            }
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                audits = audits.filter(a =>
                    (a.audit_code || '').toLowerCase().includes(s) ||
                    (a.branch_name || '').toLowerCase().includes(s) ||
                    (a.auditor_name || '').toLowerCase().includes(s) ||
                    (a.note || '').toLowerCase().includes(s)
                );
            }

            return {
                data: audits,
                allFiltered: audits,
                total: audits.length,
                totalAudits,
                perfectCount,
                diffCount,
                netDiffAmount
            };
        },

        // --- 7.6. TAB 6: LÔ HÀNG & HẠN SỬ DỤNG (FEFO) ---
        getInventoryBatches: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');

            let batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');

            if (!scopeInfo.isUnfiltered) {
                batches = batches.filter(b => scopeInfo.allowedBranchIds.has(Number(b.branch_id)));
            }

            const totalBatches = batches.length;
            const goodCount = batches.filter(b => b.expiry_status === 'GOOD').length;
            const nearExpiryCount = batches.filter(b => b.expiry_status === 'NEAR_EXPIRY').length;
            const expiredCount = batches.filter(b => b.expiry_status === 'EXPIRED').length;

            // 2. Lọc tình trạng HSD
            if (filters.expiryStatus && filters.expiryStatus !== 'all') {
                batches = batches.filter(b => b.expiry_status === filters.expiryStatus);
            }

            // 3. Tìm kiếm (mã lô, tên vật tư)
            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                batches = batches.filter(b =>
                    (b.batch_code || '').toLowerCase().includes(s) ||
                    (b.item_name || '').toLowerCase().includes(s) ||
                    (b.item_code || '').toLowerCase().includes(s)
                );
            }

            const total = batches.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = batches.slice(start, start + pageSize);

            return {
                data: paginated,
                allFiltered: batches,
                total,
                page,
                pageSize,
                totalPages,
                totalBatches,
                goodCount,
                nearExpiryCount,
                expiredCount
            };
        },

        disposeExpiredBatch: async function (payload = {}) {
            await simulateNetworkDelay(120);
            await this.ensureInventoryLoaded();

            const batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
            const idx = batches.findIndex(b => Number(b.id) === Number(payload.batchId) || b.batch_code === String(payload.batchCode || ''));
            if (idx === -1) throw new Error('Không tìm thấy lô hàng.');

            const batch = batches[idx];
            const scopeInfo = this._resolveInventoryScope({ branchId: batch.branch_id, marketId: payload.marketId, branchCode: payload.branchCode }, 'edit');
            if (!scopeInfo.allowedBranchIds.has(Number(batch.branch_id))) {
                throw new Error('403 Forbidden: Không có quyền xử lý lô hàng ngoài phạm vi chi nhánh.');
            }
            if (batch.expiry_status !== 'EXPIRED') {
                throw new Error('Chỉ áp dụng xuất hủy cho lô hàng đã hết hạn sử dụng.');
            }
            const reason = String(payload.reason || '').trim();
            if (reason.length < 5) {
                throw new Error('Vui lòng nhập lý do xử lý/xuất hủy tối thiểu 5 ký tự.');
            }
            const remaining = Number(batch.remaining_qty ?? batch.quantity ?? 0);
            const disposeQty = Number(payload.qty ?? remaining);
            if (!Number.isFinite(disposeQty) || disposeQty <= 0 || disposeQty > remaining) {
                throw new Error(`Số lượng xuất hủy không hợp lệ (Còn tồn lô: ${remaining}).`);
            }

            const newRem = Math.round((remaining - disposeQty) * 1000) / 1000;
            batch.remaining_qty = newRem;
            if (newRem <= 0) batch.status = 'DISPOSED';
            batch.disposed_reason = reason;
            batch.disposed_at = new Date().toISOString();
            localStorage.setItem(STORAGE_KEYS.INVENTORY_BATCHES, JSON.stringify(batches));

            // Giảm tồn kho thực tế của chi nhánh 1 lần duy nhất
            const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const invIdx = bInv.findIndex(i => Number(i.branch_id) === Number(batch.branch_id) && (i.item_code === batch.item_code || i.sku === batch.item_code));
            let balanceAfter = 0;
            if (invIdx !== -1) {
                const curOnHand = Number(bInv[invIdx].on_hand_qty || 0);
                const curAvail = Number(bInv[invIdx].available_qty ?? curOnHand);
                bInv[invIdx].on_hand_qty = Math.max(0, Math.round((curOnHand - disposeQty) * 1000) / 1000);
                bInv[invIdx].available_qty = Math.max(0, Math.min(bInv[invIdx].on_hand_qty, curAvail));
                balanceAfter = bInv[invIdx].available_qty;
                localStorage.setItem(STORAGE_KEYS.INVENTORY_BRANCH, JSON.stringify(bInv));
            }

            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            const brObj = this._OFFICIAL_INV_BRANCHES.find(b => b.id === Number(batch.branch_id));
            movements.unshift({
                id: 'MOV-' + Math.floor(10000 + Math.random() * 90000),
                sku: batch.item_code,
                name: batch.item_name,
                branchId: Number(batch.branch_id),
                branchName: brObj ? brObj.fullName : (batch.branch_name || ''),
                type: 'WASTE',
                typeName: 'Xuất hủy lô hết hạn',
                delta: -disposeQty,
                unit: batch.base_unit || 'đơn vị',
                balanceAfter,
                unitCost: Number(batch.import_unit_cost ?? batch.unit_cost ?? 0),
                reason: `Hủy lô hết hạn ${batch.batch_code}: ${reason}`,
                performedBy: currentAdmin.fullName || 'Quản trị viên',
                createdAt: new Date().toISOString()
            });
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return batch;
        },

        // --- 7.7. TAB 7: ĐỊNH LƯỢNG NGUYÊN LIỆU (BOM) ---
        getRecipes: async function (filters = {}) {
            await simulateNetworkDelay(100);
            await this.ensureInventoryLoaded();
            if (this.getCurrentAdmin()) {
                this._assertServiceAccess('INVENTORY', 'view');
            }

            let recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]');

            const isBakeryRecipe = (r) => {
                if (r.target_type === 'TOPPING') return false;
                const slug = (r.category_slug || '').toLowerCase();
                const cname = (r.category_name || '').toLowerCase();
                return slug.includes('banh') || cname.includes('bánh');
            };

            const totalBom = recipes.length;
            const toppingCount = recipes.filter(r => r.target_type === 'TOPPING').length;
            const bakeryCount = recipes.filter(isBakeryRecipe).length;
            const drinkCount = recipes.filter(r => r.target_type !== 'TOPPING' && !isBakeryRecipe(r)).length;
            const avgIngredients = totalBom > 0
                ? Number((recipes.reduce((s, r) => s + (Array.isArray(r.ingredients) ? r.ingredients.length : 0), 0) / totalBom).toFixed(1))
                : 0;

            if (filters.targetType && filters.targetType !== 'all') {
                if (filters.targetType === 'TOPPING') {
                    recipes = recipes.filter(r => r.target_type === 'TOPPING');
                } else if (filters.targetType === 'BAKERY') {
                    recipes = recipes.filter(isBakeryRecipe);
                } else if (filters.targetType === 'BEVERAGE') {
                    recipes = recipes.filter(r => r.target_type !== 'TOPPING' && !isBakeryRecipe(r));
                } else if (filters.targetType === 'PRODUCT' || filters.targetType === 'SKU') {
                    recipes = recipes.filter(r => r.target_type === 'SKU' || r.target_type === 'PRODUCT');
                } else {
                    recipes = recipes.filter(r => r.target_type === filters.targetType);
                }
            }

            if (filters.search) {
                const s = filters.search.toLowerCase().trim();
                recipes = recipes.filter(r =>
                    (r.target_name || '').toLowerCase().includes(s) ||
                    (r.sku_code || '').toLowerCase().includes(s) ||
                    (r.size_label || '').toLowerCase().includes(s) ||
                    (r.portion_note || '').toLowerCase().includes(s) ||
                    (Array.isArray(r.ingredients) && r.ingredients.some(ing => (ing.item_name || '').toLowerCase().includes(s)))
                );
            }

            const total = recipes.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = recipes.slice(start, start + pageSize);

            return {
                data: paginated,
                allFiltered: recipes,
                total,
                page,
                pageSize,
                totalPages,
                totalBom,
                drinkCount,
                toppingCount,
                bakeryCount,
                avgIngredients
            };
        },

        getRecipeDetail: async function (id) {
            await simulateNetworkDelay(80);
            await this.ensureInventoryLoaded();
            if (this.getCurrentAdmin()) {
                this._assertServiceAccess('INVENTORY', 'view');
            }

            const recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]');
            const recipe = recipes.find(r => Number(r.recipe_id) === Number(id));
            if (!recipe) throw new Error('Không tìm thấy công thức định lượng.');

            return recipe;
        },

        getLowStockAlerts: async function (filters = {}) {
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(filters, 'view');
            let inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            if (!scopeInfo.isUnfiltered) {
                inventory = inventory.filter(i => scopeInfo.allowedBranchIds.has(Number(i.branch_id)));
            }
            return inventory.filter(i => {
                const qty = Number(i.available_qty !== undefined ? i.available_qty : i.stockQuantity || 0);
                const min = i.min_stock_threshold !== undefined && i.min_stock_threshold !== null ? Number(i.min_stock_threshold) : null;
                return qty <= 0 || (min !== null && qty <= min);
            });
        },

        // --- 7.8. CHI TIẾT VẬT TƯ & NGHIỆP VỤ GHI ---

        getItemDetail: async function (sku, scope = {}) {
            await simulateNetworkDelay(50);
            await this.ensureInventoryLoaded();
            const scopeInfo = this._resolveInventoryScope(scope, 'view');
            const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
            const recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]');

            let itemBranches = bInv.filter(i => (i.item_code || i.sku) === sku);
            if (!scopeInfo.isUnfiltered) {
                itemBranches = itemBranches.filter(i => scopeInfo.allowedBranchIds.has(Number(i.branch_id)));
            }
            const item = itemBranches[0] || bInv.find(i => (i.item_code || i.sku) === sku) || { item_code: sku, item_name: sku, base_unit: 'đơn vị' };

            const totalChainStock = itemBranches.reduce((sum, b) => sum + Number(b.on_hand_qty !== undefined ? b.on_hand_qty : b.stockQuantity || 0), 0);
            const totalChainAvailable = itemBranches.reduce((sum, b) => sum + Number(b.available_qty !== undefined ? b.available_qty : b.stockQuantity || 0), 0);
            const avgCost = itemBranches.length > 0 ? (itemBranches.reduce((sum, b) => sum + Number(b.moving_avg_cost || 0), 0) / itemBranches.length) : 0;

            let itemBatches = batches.filter(b => (b.item_code || b.sku) === sku);
            if (!scopeInfo.isUnfiltered) {
                itemBatches = itemBatches.filter(b => scopeInfo.allowedBranchIds.has(Number(b.branch_id)));
            }

            // Tìm các công thức có nguyên liệu này (hệ số tiêu hao 1.02 => 2% hao hụt, chi phí = qty * avgCost * 1.02)
            const matchingRecipes = [];
            recipes.forEach(r => {
                if (Array.isArray(r.ingredients)) {
                    const found = r.ingredients.find(ing => ing.item_code === sku);
                    if (found) {
                        const wf = Number(found.waste_factor ?? 1);
                        const factor = wf >= 1 ? wf : (1 + wf);
                        const lossPct = wf >= 1 ? (wf - 1) * 100 : wf * 100;
                        matchingRecipes.push({
                            recipe_id: r.recipe_id,
                            sku_code: r.sku_code || '',
                            size_label: r.size_label || r.portion_note || '',
                            category_slug: r.category_slug || '',
                            category_name: r.category_name || '',
                            target_name: r.target_name,
                            target_type: r.target_type,
                            qty_per_portion: found.qty_per_portion,
                            base_unit: found.base_unit || item.base_unit,
                            waste_factor: factor,
                            loss_percent: Number(lossPct.toFixed(1)),
                            cost_share: Math.round(Number(found.qty_per_portion || 0) * avgCost * factor)
                        });
                    }
                }
            });

            return {
                item,
                totalChainStock,
                totalChainAvailable,
                avgCost,
                branches: itemBranches,
                batches: itemBatches,
                recipes: matchingRecipes
            };
        },

        createPurchaseOrder: async function (payload) {
            await simulateNetworkDelay(120);
            await this.ensureInventoryLoaded();

            const branchId = Number(payload.branchId);
            const scopeInfo = this._resolveInventoryScope({ branchId, marketId: payload.marketId, branchCode: payload.branchCode }, 'create');
            if (!scopeInfo.allowedBranchIds.has(branchId)) {
                throw new Error('403 Forbidden: Không có quyền tạo phiếu nhập kho cho chi nhánh này.');
            }

            const qty = Number(payload.qty);
            const unitPrice = Number(payload.unitPrice);
            if (!Number.isFinite(qty) || qty <= 0) throw new Error('Số lượng nhập phải lớn hơn 0.');
            if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new Error('Đơn giá nhập không hợp lệ.');

            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');
            const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');

            const branchObj = this._OFFICIAL_INV_BRANCHES.find(b => b.id === branchId);
            const branchName = branchObj ? branchObj.fullName : ('Chi nhánh ' + branchId);

            // Lấy tên nhà cung cấp từ danh mục chính thức (suppliers_master) & chặn NCC đã ngừng hợp tác
            let supplierName = payload.supplierName || '';
            await this.ensureSuppliersLoaded();
            const allSuppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const matchedSup = allSuppliers.find(s => Number(s.id) === Number(payload.supplierId) || s.code === String(payload.supplierId));
            if (matchedSup) {
                if (matchedSup.is_active === false) {
                    throw new Error(`Nhà cung cấp "${matchedSup.name}" đã ngừng hợp tác, không thể lập phiếu nhập hàng mới.`);
                }
                if (!supplierName) supplierName = matchedSup.name;
            }
            if (!supplierName) supplierName = 'Nhà cung cấp đối tác';

            const totalAmount = Math.round(qty * unitPrice);
            const poId = (orders.reduce((mx, o) => Math.max(mx, Number(o.id || 0)), 0)) + 1;
            const poCode = 'PO-' + new Date().getFullYear() + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(poId).padStart(3, '0');
            const batchCode = (payload.batchCode || '').trim() || ('BATCH-' + new Date().getFullYear() + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(batches.length + 1).padStart(3, '0'));

            const newPo = {
                id: poId,
                po_code: poCode,
                branch_id: branchId,
                branch_code: branchObj ? branchObj.code : '',
                branch_name: branchName,
                supplier_id: Number(payload.supplierId) || null,
                supplier_name: supplierName,
                total_items: 1,
                total_amount: totalAmount,
                ordered_at: new Date().toISOString(),
                received_at: new Date().toISOString(),
                status: 'RECEIVED',
                note: (payload.note || '').trim() || 'Nhập hàng bổ sung theo kế hoạch',
                items: [{
                    sku: payload.itemCode,
                    name: payload.itemName,
                    unit: payload.unit || 'đơn vị',
                    qty,
                    price: unitPrice,
                    total: totalAmount,
                    batchCode,
                    expiryDate: payload.expiryDate || null
                }]
            };

            orders.unshift(newPo);
            localStorage.setItem(STORAGE_KEYS.PURCHASE_ORDERS, JSON.stringify(orders));

            // Tăng tồn kho thực tế và khả dụng trong reve_branch_inventory
            const invIndex = bInv.findIndex(i => Number(i.branch_id) === branchId && (i.item_code === payload.itemCode || i.sku === payload.itemCode));
            if (invIndex !== -1) {
                const current = bInv[invIndex];
                const oldQty = Number(current.on_hand_qty !== undefined ? current.on_hand_qty : current.stockQuantity || 0);
                const oldCost = Number(current.moving_avg_cost || 0);
                const newQty = oldQty + qty;
                const newCost = newQty > 0 ? Math.round(((oldQty * oldCost) + (qty * unitPrice)) / newQty) : unitPrice;

                bInv[invIndex].on_hand_qty = newQty;
                bInv[invIndex].available_qty = (Number(current.available_qty ?? oldQty) + qty);
                bInv[invIndex].moving_avg_cost = newCost;
            } else {
                bInv.push({
                    branch_id: branchId,
                    branch_code: branchObj ? branchObj.code : '',
                    branch_name: branchName,
                    market_name: branchObj ? branchObj.marketName : '',
                    item_code: payload.itemCode,
                    item_name: payload.itemName,
                    base_unit: payload.unit || 'đơn vị',
                    on_hand_qty: qty,
                    available_qty: qty,
                    reserved_qty: 0,
                    min_stock_threshold: null,
                    moving_avg_cost: unitPrice,
                    supplier_name: supplierName
                });
            }
            localStorage.setItem(STORAGE_KEYS.INVENTORY_BRANCH, JSON.stringify(bInv));

            const expVal = (payload.expiryDate || '').trim() || null;
            const daysLeft = expVal ? Math.ceil((new Date(expVal).getTime() - Date.now()) / 86400000) : null;
            const expStatus = !expVal ? 'NO_EXPIRY' : (daysLeft <= 0 ? 'EXPIRED' : (daysLeft <= 7 ? 'NEAR_EXPIRY' : 'GOOD'));

            const newBatch = {
                id: (batches.reduce((mx, b) => Math.max(mx, Number(b.id || 0)), 0)) + 1,
                batch_code: batchCode,
                po_code: poCode,
                branch_id: branchId,
                branch_code: branchObj ? branchObj.code : '',
                branch_name: branchName,
                item_code: payload.itemCode,
                item_name: payload.itemName,
                supplier_name: supplierName,
                initial_qty: qty,
                remaining_qty: qty,
                import_unit_cost: unitPrice,
                base_unit: payload.unit || 'đơn vị',
                received_at: new Date().toISOString(),
                manufactured_at: new Date().toISOString().split('T')[0],
                expired_at: expVal,
                days_to_expiry: daysLeft,
                status: 'ACTIVE',
                expiry_status: expStatus
            };
            batches.unshift(newBatch);
            localStorage.setItem(STORAGE_KEYS.INVENTORY_BATCHES, JSON.stringify(batches));

            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            movements.unshift({
                id: 'MOV-' + Math.floor(10000 + Math.random() * 90000),
                sku: payload.itemCode,
                name: payload.itemName,
                branchId,
                branchName,
                type: 'STOCK_IN',
                typeName: 'Nhập kho',
                delta: qty,
                unit: payload.unit || 'đơn vị',
                balanceAfter: invIndex !== -1 ? bInv[invIndex].on_hand_qty : qty,
                unitCost: unitPrice,
                reason: `Nhập kho mua hàng từ ${supplierName} (PO: ${poCode})`,
                performedBy: currentAdmin.fullName || 'Quản trị viên',
                createdAt: new Date().toISOString()
            });
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return { newPo, newBatch };
        },

        confirmTransferReceipt: async function (transferId) {
            await simulateNetworkDelay(120);
            await this.ensureInventoryLoaded();

            const transfers = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_TRANSFERS) || '[]');
            const bInv = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS) || '[]');

            const trf = transfers.find(t => Number(t.id) === Number(transferId));
            if (!trf) throw new Error('Không tìm thấy lệnh điều chuyển.');
            if (trf.status === 'COMPLETED') throw new Error('Lệnh điều chuyển này đã hoàn tất trước đó.');

            const isInvalidDest = Boolean(trf.needs_reconciliation) || !this._OFFICIAL_INV_BRANCHES.some(b => b.id === Number(trf.to_branch_id));
            if (isInvalidDest) {
                throw new Error('Không thể xác nhận lệnh điều chuyển có kho đích không hợp lệ (cần đối soát).');
            }

            // Kiểm tra quyền xác nhận nhận hàng thuộc phạm vi chi nhánh đích
            const scopeInfo = this._resolveInventoryScope({ branchId: trf.to_branch_id }, 'edit');
            if (!scopeInfo.allowedBranchIds.has(Number(trf.to_branch_id))) {
                throw new Error('403 Forbidden: Chỉ chi nhánh nhận trong phạm vi được phân quyền mới được xác nhận nhận hàng.');
            }

            trf.status = 'COMPLETED';
            trf.received_at = new Date().toISOString();
            localStorage.setItem(STORAGE_KEYS.STOCK_TRANSFERS, JSON.stringify(transfers));

            const destIdx = bInv.findIndex(i => Number(i.branch_id) === Number(trf.to_branch_id) && (i.item_code === trf.item_code || i.item_name === trf.item_name));
            if (destIdx !== -1) {
                bInv[destIdx].on_hand_qty = Number(bInv[destIdx].on_hand_qty || 0) + Number(trf.qty);
                bInv[destIdx].available_qty = Number(bInv[destIdx].available_qty || 0) + Number(trf.qty);
                localStorage.setItem(STORAGE_KEYS.INVENTORY_BRANCH, JSON.stringify(bInv));
            }

            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            movements.unshift({
                id: 'MOV-' + Math.floor(10000 + Math.random() * 90000),
                sku: trf.item_code || 'TRF-SKU',
                name: trf.item_name,
                branchId: Number(trf.to_branch_id),
                branchName: trf.to_branch_name,
                type: 'STOCK_IN',
                typeName: 'Nhập điều chuyển',
                delta: Number(trf.qty),
                unit: trf.unit,
                balanceAfter: destIdx !== -1 ? bInv[destIdx].on_hand_qty : Number(trf.qty),
                unitCost: destIdx !== -1 ? Number(bInv[destIdx].moving_avg_cost || 0) : 0,
                reason: 'Nhận hàng điều chuyển từ ' + trf.from_branch_name + ' (' + trf.transfer_code + ')',
                performedBy: currentAdmin.fullName || 'Quản trị viên',
                createdAt: new Date().toISOString()
            });
            localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));

            return trf;
        },
        exportInventoryExcel: async function (activeTab = 'stock', filterInfo = {}) {
            this._assertServiceAccess('INVENTORY', 'export');
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được nạp. Không thể tạo file Excel.');
            }

            await this.ensureInventoryLoaded();
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên', role: 'SUPER_ADMIN' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const canReadCost = !this.getCurrentAdmin() || currentAdmin.role === 'SUPER_ADMIN' ||
                (Array.isArray(currentAdmin.permissions) && currentAdmin.permissions.includes('FINANCE_SENSITIVE_READ'));

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = exporterName;
            workbook.created = new Date();
            workbook.modified = new Date();

            const pad2 = n => String(n).padStart(2, '0');
            const now = new Date();
            const exportTimeStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const dateTag = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
            const fmtDateOnly = (v) => {
                if (!v) return '-';
                const d = new Date(v);
                return Number.isNaN(d.getTime()) ? String(v) : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
            };
            const fmtDateTime = (v) => {
                if (!v) return '-';
                const d = new Date(v);
                return Number.isNaN(d.getTime()) ? String(v) : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
            };

            const scopeLabel = filterInfo.branchId && filterInfo.branchId !== 'all'
                ? (this._OFFICIAL_INV_BRANCHES.find(b => Number(b.id) === Number(filterInfo.branchId))?.fullName || `Chi nhánh #${filterInfo.branchId}`)
                : (filterInfo.branchCode && filterInfo.branchCode !== 'all'
                    ? filterInfo.branchCode
                    : (filterInfo.marketId && filterInfo.marketId !== 'all' ? `Thị trường ${filterInfo.marketId}` : 'Toàn hệ thống (6 chi nhánh)'));
            const metaLine = `Phạm vi: ${scopeLabel} | Ngày chốt nguồn: 30/11/2026 | Xuất lúc: ${exportTimeStr} | Người xuất: ${exporterName}`;

            let fileName = `REVE_Kho_${activeTab}_${dateTag}.xlsx`;

            if (activeTab === 'stock') {
                fileName = `REVE_Ton_Kho_${dateTag}.xlsx`;
                const res = await this.getInventory({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = canReadCost
                    ? ['STT', 'Mã SKU', 'Tên Vật Tư / Hàng Hóa', 'Phân Loại', 'Đơn vị', 'Chi Nhánh', 'Tồn Thực Tế', 'Tồn Khả Dụng', 'Tồn Tối Thiểu', 'Giá Vốn Bình Quân (đ)', 'Giá Trị Tồn (đ)', 'Nhà Cung Cấp', 'Tình Trạng']
                    : ['STT', 'Mã SKU', 'Tên Vật Tư / Hàng Hóa', 'Phân Loại', 'Đơn vị', 'Chi Nhánh', 'Tồn Thực Tế', 'Tồn Khả Dụng', 'Tồn Tối Thiểu', 'Nhà Cung Cấp', 'Tình Trạng'];
                const sh = this._initReveExcelSheet(workbook, 'Tồn Kho Vật Tư', 'BÁO CÁO TỒN KHO CHI NHÁNH', metaLine, headers);

                rows.forEach((item, idx) => {
                    const onHand = Number(item.on_hand_qty !== undefined ? item.on_hand_qty : item.stockQuantity || 0);
                    const avail = Number(item.available_qty !== undefined ? item.available_qty : onHand);
                    const min = item.min_stock_threshold !== undefined && item.min_stock_threshold !== null ? Number(item.min_stock_threshold) : null;
                    const cost = Number(item.moving_avg_cost || item.costPrice || 0);
                    const statusLabel = avail <= 0 ? 'Hết hàng' : (min === null ? 'Chưa thiết lập' : (avail <= min ? 'Sắp hết' : 'An toàn'));
                    const typeLabel = item.item_type === 'RAW_MATERIAL' ? 'Nguyên vật liệu' : (item.item_type === 'PACKAGING' ? 'Bao bì & Ly nắp' : 'Bán lẻ / Khác');

                    const vals = canReadCost
                        ? [idx + 1, String(item.item_code || item.sku || ''), String(item.item_name || item.name || ''), typeLabel, String(item.base_unit || item.unit || ''), String(item.branch_name || ''), onHand, avail, min ?? 'Chưa thiết lập', cost, Math.round(onHand * cost), String(item.supplier_name || '-'), statusLabel]
                        : [idx + 1, String(item.item_code || item.sku || ''), String(item.item_name || item.name || ''), typeLabel, String(item.base_unit || item.unit || ''), String(item.branch_name || ''), onHand, avail, min ?? 'Chưa thiết lập', String(item.supplier_name || '-'), statusLabel];
                    const r = sh.addRow(vals);
                    r.getCell(2).numFmt = '@';
                    r.getCell(7).numFmt = '#,##0.###';
                    r.getCell(8).numFmt = '#,##0.###';
                    if (min !== null) r.getCell(9).numFmt = '#,##0.###';
                    if (canReadCost) {
                        r.getCell(10).numFmt = '#,##0 "đ"';
                        r.getCell(11).numFmt = '#,##0 "đ"';
                    }
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 15, 3: 32, 4: 18, 5: 10, 6: 22, 7: 14, 8: 14, 9: 14 } });
            } else if (activeTab === 'receipts') {
                fileName = `REVE_Nhap_Kho_PO_${dateTag}.xlsx`;
                const res = await this.getPurchaseOrders({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = canReadCost
                    ? ['STT', 'Mã Phiếu PO', 'Chi Nhánh Nhập', 'Nhà Cung Cấp', 'Số Mặt Hàng', 'Tổng Giá Trị (đ)', 'Ngày Đặt Hàng', 'Ngày Nhập Kho', 'Trạng Thái', 'Ghi Chú']
                    : ['STT', 'Mã Phiếu PO', 'Chi Nhánh Nhập', 'Nhà Cung Cấp', 'Số Mặt Hàng', 'Ngày Đặt Hàng', 'Ngày Nhập Kho', 'Trạng Thái', 'Ghi Chú'];
                const sh = this._initReveExcelSheet(workbook, 'Phiếu Nhập Kho', 'BÁO CÁO PHIẾU NHẬP KHO NHÀ CUNG CẤP', metaLine, headers);

                rows.forEach((po, idx) => {
                    const isRec = po.status === 'RECEIVED' || po.status === 'COMPLETED';
                    const vals = canReadCost
                        ? [idx + 1, String(po.po_code || ''), String(po.branch_name || ''), String(po.supplier_name || ''), Number(po.total_items || 1), Number(po.total_amount || 0), fmtDateOnly(po.ordered_at), fmtDateOnly(po.received_at), isRec ? 'Đã nhập kho' : 'Chờ giao', String(po.note || '')]
                        : [idx + 1, String(po.po_code || ''), String(po.branch_name || ''), String(po.supplier_name || ''), Number(po.total_items || 1), fmtDateOnly(po.ordered_at), fmtDateOnly(po.received_at), isRec ? 'Đã nhập kho' : 'Chờ giao', String(po.note || '')];
                    const r = sh.addRow(vals);
                    r.getCell(2).numFmt = '@';
                    r.getCell(5).numFmt = '#,##0';
                    if (canReadCost) r.getCell(6).numFmt = '#,##0 "đ"';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 22, 3: 24, 4: 30, 5: 13 } });
            } else if (activeTab === 'issues') {
                fileName = `REVE_Xuat_Kho_${dateTag}.xlsx`;
                const res = await this.getStockMovements({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = canReadCost
                    ? ['STT', 'Mã Giao Dịch', 'Mã SKU', 'Tên Vật Tư', 'Chi Nhánh', 'Số Lượng Xuất', 'Đơn vị', 'Tồn Sau Xuất', 'Giá Trị Xuất (đ)', 'Loại / Lý Do', 'Người Thực Hiện', 'Thời Gian']
                    : ['STT', 'Mã Giao Dịch', 'Mã SKU', 'Tên Vật Tư', 'Chi Nhánh', 'Số Lượng Xuất', 'Đơn vị', 'Tồn Sau Xuất', 'Loại / Lý Do', 'Người Thực Hiện', 'Thời Gian'];
                const sh = this._initReveExcelSheet(workbook, 'Xuất Kho & Hao Hụt', 'BÁO CÁO XUẤT KHO & HAO HỤT', metaLine, headers);

                rows.forEach((m, idx) => {
                    const uc = Number(m.unitCost ?? m.costPrice ?? 0);
                    const valAmt = uc > 0 ? Math.round(Math.abs(Number(m.delta || 0)) * uc) : 0;
                    const vals = canReadCost
                        ? [idx + 1, String(m.id || ''), String(m.sku || ''), String(m.name || ''), String(m.branchName || ''), Math.abs(Number(m.delta || 0)), String(m.unit || ''), Number(m.balanceAfter ?? 0), valAmt, String(m.reason || ''), String(m.performedBy || ''), fmtDateTime(m.createdAt)]
                        : [idx + 1, String(m.id || ''), String(m.sku || ''), String(m.name || ''), String(m.branchName || ''), Math.abs(Number(m.delta || 0)), String(m.unit || ''), Number(m.balanceAfter ?? 0), String(m.reason || ''), String(m.performedBy || ''), fmtDateTime(m.createdAt)];
                    const r = sh.addRow(vals);
                    r.getCell(2).numFmt = '@';
                    r.getCell(3).numFmt = '@';
                    r.getCell(6).numFmt = '#,##0.###';
                    r.getCell(8).numFmt = '#,##0.###';
                    if (canReadCost) r.getCell(9).numFmt = '#,##0 "đ"';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 14, 3: 15, 4: 28, 5: 24 } });
            } else if (activeTab === 'transfers') {
                fileName = `REVE_Dieu_Chuyen_Kho_${dateTag}.xlsx`;
                const res = await this.getStockTransfers({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = ['STT', 'Mã Lệnh', 'Chi Nhánh Gửi', 'Chi Nhánh Nhận', 'Mã Vật Tư', 'Tên Vật Tư', 'Số Lượng', 'Đơn vị', 'Trạng Thái', 'Ngày Xuất', 'Ngày Nhận', 'Ghi Chú'];
                const sh = this._initReveExcelSheet(workbook, 'Điều Chuyển Kho', 'BÁO CÁO LỆNH ĐIỀU CHUYỂN LIÊN CHI NHÁNH', metaLine, headers);

                rows.forEach((t, idx) => {
                    const isRecon = Boolean(t.needs_reconciliation) || !this._OFFICIAL_INV_BRANCHES.some(b => b.id === Number(t.to_branch_id));
                    const st = isRecon ? 'Cần đối soát kho đích' : (t.status === 'COMPLETED' ? 'Đã nhận hàng' : (t.status === 'IN_TRANSIT' ? 'Đang vận chuyển' : 'Chờ duyệt'));
                    const r = sh.addRow([idx + 1, String(t.transfer_code || ''), String(t.from_branch_name || ''), String(t.to_branch_name || ''), String(t.item_code || ''), String(t.item_name || ''), Number(t.qty || 0), String(t.unit || ''), st, fmtDateTime(t.shipped_at), fmtDateTime(t.received_at), String(t.reconciliation_note || t.note || '')]);
                    r.getCell(2).numFmt = '@';
                    r.getCell(5).numFmt = '@';
                    r.getCell(7).numFmt = '#,##0.###';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 18, 3: 26, 4: 26, 5: 14, 6: 26 } });
            } else if (activeTab === 'audits') {
                fileName = `REVE_Kiem_Ke_Kho_${dateTag}.xlsx`;
                const res = await this.getStockAudits({ ...filterInfo });
                const rows = res.allFiltered || res.data || [];
                const headers = canReadCost
                    ? ['STT', 'Mã Đợt Kiểm Kê', 'Chi Nhánh', 'Ngày Kiểm Kê', 'Người Kiểm Kê', 'Tổng Vật Tư', 'Khớp Sổ Sách', 'Số Vật Tư Lệch', 'Chênh Lệch Ròng (đ)', 'Trạng Thái', 'Ghi Chú']
                    : ['STT', 'Mã Đợt Kiểm Kê', 'Chi Nhánh', 'Ngày Kiểm Kê', 'Người Kiểm Kê', 'Tổng Vật Tư', 'Khớp Sổ Sách', 'Số Vật Tư Lệch', 'Trạng Thái', 'Ghi Chú'];
                const sh = this._initReveExcelSheet(workbook, 'Kiểm Kê Kho', 'BÁO CÁO ĐỢT KIỂM KÊ KHO ĐỊNH KỲ', metaLine, headers);

                rows.forEach((a, idx) => {
                    const vals = canReadCost
                        ? [idx + 1, String(a.audit_code || ''), String(a.branch_name || ''), fmtDateOnly(a.audit_date), String(a.auditor_name || ''), Number(a.total_items || 0), Number(a.matched_items || 0), Number(a.diff_items || 0), Number(a.net_diff_amount || 0), String(a.status || 'BALANCED'), String(a.note || '')]
                        : [idx + 1, String(a.audit_code || ''), String(a.branch_name || ''), fmtDateOnly(a.audit_date), String(a.auditor_name || ''), Number(a.total_items || 0), Number(a.matched_items || 0), Number(a.diff_items || 0), String(a.status || 'BALANCED'), String(a.note || '')];
                    const r = sh.addRow(vals);
                    r.getCell(2).numFmt = '@';
                    if (canReadCost) r.getCell(9).numFmt = '#,##0 "đ"';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 18, 3: 24, 4: 14, 5: 22 } });
            } else if (activeTab === 'batches') {
                fileName = `REVE_Lo_Hang_FEFO_${dateTag}.xlsx`;
                const res = await this.getInventoryBatches({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = canReadCost
                    ? ['STT', 'Mã Lô', 'Mã SKU', 'Tên Vật Tư', 'Chi Nhánh', 'Ngày Sản Xuất', 'Hạn Sử Dụng', 'Còn Lại', 'Đơn vị', 'Giá Nhập (đ)', 'Tình Trạng HSD', 'Trạng Thái Lô']
                    : ['STT', 'Mã Lô', 'Mã SKU', 'Tên Vật Tư', 'Chi Nhánh', 'Ngày Sản Xuất', 'Hạn Sử Dụng', 'Còn Lại', 'Đơn vị', 'Tình Trạng HSD', 'Trạng Thái Lô'];
                const sh = this._initReveExcelSheet(workbook, 'Lô Hàng FEFO', 'BÁO CÁO LÔ HÀNG & HẠN SỬ DỤNG (FEFO)', metaLine, headers);

                rows.forEach((b, idx) => {
                    const qty = Number(b.remaining_qty ?? b.quantity ?? 0);
                    const cost = Number(b.import_unit_cost ?? b.unit_cost ?? 0);
                    const expLabel = b.expiry_status === 'EXPIRED' ? 'Đã hết hạn' : (b.expiry_status === 'NEAR_EXPIRY' ? 'Cận hạn' : (b.expiry_status === 'GOOD' ? 'Còn hạn' : 'Không yêu cầu HSD'));
                    const vals = canReadCost
                        ? [idx + 1, String(b.batch_code || ''), String(b.item_code || ''), String(b.item_name || ''), String(b.branch_name || ''), fmtDateOnly(b.manufactured_at || b.mfg_date), fmtDateOnly(b.expired_at || b.expiry_date), qty, String(b.base_unit || ''), cost, expLabel, String(b.status || 'ACTIVE')]
                        : [idx + 1, String(b.batch_code || ''), String(b.item_code || ''), String(b.item_name || ''), String(b.branch_name || ''), fmtDateOnly(b.manufactured_at || b.mfg_date), fmtDateOnly(b.expired_at || b.expiry_date), qty, String(b.base_unit || ''), expLabel, String(b.status || 'ACTIVE')];
                    const r = sh.addRow(vals);
                    r.getCell(2).numFmt = '@';
                    r.getCell(3).numFmt = '@';
                    r.getCell(8).numFmt = '#,##0.###';
                    if (canReadCost) r.getCell(10).numFmt = '#,##0 "đ"';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 22, 3: 15, 4: 28, 5: 22 } });
            } else {
                fileName = `REVE_Dinh_Luong_BOM_${dateTag}.xlsx`;
                const res = await this.getRecipes({ ...filterInfo, page: 1, pageSize: 10000 });
                const rows = res.allFiltered || res.data || [];
                const headers = ['STT', 'Mã SKU', 'Tên Món / Công Thức', 'Quy Cách', 'Phân Loại', 'Số Vật Tư', 'Phiên Bản', 'Trạng Thái', 'Thành Phần Định Lượng'];
                const sh = this._initReveExcelSheet(workbook, 'Định Lượng BOM', 'BẢNG ĐỊNH LƯỢNG NGUYÊN LIỆU (BOM)', metaLine, headers);

                rows.forEach((r, idx) => {
                    const isTop = r.target_type === 'TOPPING';
                    const isBak = !isTop && ((r.category_slug || '').includes('banh') || (r.category_name || '').toLowerCase().includes('bánh'));
                    const catLabel = isTop ? 'Topping' : (isBak ? 'Bánh & Đóng gói' : 'Đồ uống');
                    const ingSummary = Array.isArray(r.ingredients)
                        ? r.ingredients.map(i => `${i.qty_per_portion} ${i.base_unit} ${i.item_name}`).join(', ')
                        : '-';
                    const row = sh.addRow([idx + 1, String(r.sku_code || ''), String(r.target_name || ''), String(r.size_label || r.portion_note || 'Tiêu chuẩn'), catLabel, Array.isArray(r.ingredients) ? r.ingredients.length : 0, `v${r.version || 1}`, r.is_active === false ? 'Ngừng áp dụng' : 'Đang áp dụng', ingSummary]);
                    row.getCell(2).numFmt = '@';
                });
                this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 18, 3: 28, 4: 14, 5: 18, 9: 44 } });
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

            this.logActivity({
                action: 'EXPORT_INVENTORY_EXCEL',
                detail: `Xuất file Excel kho (${activeTab}, phạm vi: ${scopeLabel}): ${fileName}`,
                entityType: 'INVENTORY'
            });

            return { success: true, fileName };
        },


        // 8. BÁO CÁO KINH DOANH ĐA CHIỀU & XUẤT EXCEL (FE-05G)
        getReportsData: async function (dateRange = 'month', scope = {}) {
            this._assertServiceAccess('FINANCE_BI', 'view');
            scope = this._enforceScope(scope);
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const stats = await this.getDashboardStats(dateRange, scope);
            const periodKey = stats.periodKey || 'month';
            const chKey = bi.channel_breakdown[periodKey] ? periodKey : 'month';
            const chScoped = this._filterRowsByScope(bi.channel_breakdown[chKey] || [], scope);

            // 1. Kênh bán (POS & Website) & Phương thức nhận hàng
            const channelTotals = {
                IN_STORE: { channel_code: 'IN_STORE', channel_name: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0, gross_sales: 0, discount_amount: 0 },
                ONLINE_WEB: { channel_code: 'ONLINE_WEB', channel_name: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0, gross_sales: 0, discount_amount: 0 }
            };
            const fulfillmentTotals = {
                DINE_IN: { code: 'DINE_IN', label: 'Dùng tại quán', channel: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0 },
                TAKEAWAY: { code: 'TAKEAWAY', label: 'Mang đi', channel: 'POS — Bán tại cửa hàng', orders: 0, net_revenue: 0 },
                DELIVERY: { code: 'DELIVERY', label: 'Giao hàng tận nơi', channel: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0 },
                STORE_PICKUP: { code: 'STORE_PICKUP', label: 'Đặt trước lấy tại quán', channel: 'Website — Bán trực tuyến', orders: 0, net_revenue: 0 }
            };
            chScoped.forEach(r => {
                if (channelTotals[r.channel_code]) {
                    channelTotals[r.channel_code].orders += (r.orders || 0);
                    channelTotals[r.channel_code].net_revenue += (r.net_revenue || 0);
                    channelTotals[r.channel_code].gross_sales += (r.gross_sales || 0);
                    channelTotals[r.channel_code].discount_amount += (r.discount_amount || 0);
                }
                if (fulfillmentTotals[r.fulfillment_type]) {
                    fulfillmentTotals[r.fulfillment_type].orders += (r.orders || 0);
                    fulfillmentTotals[r.fulfillment_type].net_revenue += (r.net_revenue || 0);
                }
            });
            const totalChRev = Object.values(channelTotals).reduce((s, c) => s + c.net_revenue, 0);
            const channels = Object.values(channelTotals).map(c => ({
                ...c,
                aov: c.orders > 0 ? Math.round(c.net_revenue / c.orders) : 0,
                share_pct: totalChRev > 0 ? Number(((c.net_revenue / totalChRev) * 100).toFixed(1)) : 0
            }));
            const fulfillments = Object.values(fulfillmentTotals).map(f => ({
                ...f,
                aov: f.orders > 0 ? Math.round(f.net_revenue / f.orders) : 0,
                share_pct: totalChRev > 0 ? Number(((f.net_revenue / totalChRev) * 100).toFixed(1)) : 0
            }));

            // 2. Thị trường (3 thị trường: tổng hợp vs trung bình/chi nhánh)
            const marketNames = { HCM: 'TP. Hồ Chí Minh', HN: 'Hà Nội', DN: 'Đà Nẵng' };
            const marketMap = {};
            const totalNetAll = stats.branchSummary.reduce((s, b) => s + (b.net_revenue || 0), 0);
            stats.branchSummary.forEach(b => {
                if (!marketMap[b.market_code]) {
                    marketMap[b.market_code] = { market_code: b.market_code, market_name: marketNames[b.market_code] || b.market_code, branch_count: 0, completed_orders: 0, net_revenue: 0, gross_profit: 0, opex: 0, profit_after_opex: 0 };
                }
                marketMap[b.market_code].branch_count += 1;
                marketMap[b.market_code].completed_orders += b.completed_orders;
                marketMap[b.market_code].net_revenue += b.net_revenue;
                marketMap[b.market_code].gross_profit += b.gross_profit;
                marketMap[b.market_code].opex += (b.opex || 0);
                marketMap[b.market_code].profit_after_opex += (b.profit_after_opex || 0);
            });
            const markets = Object.values(marketMap).map(m => ({
                ...m,
                avg_rev_per_branch: m.branch_count > 0 ? Math.round(m.net_revenue / m.branch_count) : 0,
                avg_orders_per_branch: m.branch_count > 0 ? Math.round(m.completed_orders / m.branch_count) : 0,
                gross_margin_pct: m.net_revenue > 0 ? Number(((m.gross_profit / m.net_revenue) * 100).toFixed(1)) : 0,
                share_pct: totalNetAll > 0 ? Number(((m.net_revenue / totalNetAll) * 100).toFixed(1)) : 0
            })).sort((a, b) => b.net_revenue - a.net_revenue);

            // 3. Phân khúc khách hàng (FE-05D — 5 nhóm hành vi chuẩn, lọc theo phạm vi)
            if (typeof this.ensureCustomersLoaded === 'function') {
                try { await this.ensureCustomersLoaded(); } catch {}
            }
            const allCustomers = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '[]');
            const branchIdToMeta = {};
            (bi.branches || []).forEach(b => { branchIdToMeta[Number(b.id)] = b; });
            const chFilter = (scope.channel && scope.channel !== 'ALL' && scope.channel !== 'all') ? scope.channel : 'ALL';
            const scopedCustomers = allCustomers.filter(c => {
                const bMeta = branchIdToMeta[Number(c.primaryBranchId)];
                if (scope.marketId && scope.marketId !== 'all' && scope.marketId !== 'ALL') {
                    if (!bMeta || bMeta.market_code !== scope.marketId) return false;
                }
                if (scope.branchCode && scope.branchCode !== 'all' && scope.branchCode !== 'ALL') {
                    if (!bMeta || bMeta.code !== scope.branchCode) return false;
                }
                if (chFilter !== 'ALL') {
                    if (c.primaryChannel && c.primaryChannel !== chFilter) return false;
                }
                return true;
            });

            const BEHAVIOR_ORDER = [
                'Khách hàng thường xuyên',
                'Khách hàng mua lại',
                'Khách hàng mới',
                'Khách hàng lâu chưa quay lại',
                'Chưa phát sinh giao dịch'
            ];
            const segMap = {};
            BEHAVIOR_ORDER.forEach(lbl => {
                segMap[lbl] = { segment: lbl, count: 0, total_spent: 0, total_orders: 0, total_points: 0 };
            });
            let activeInScopeCount = 0;
            let firstTimeCount = 0;
            let repeatCount = 0;
            let identifiedOrdersCount = 0;
            let pointsEarned = 0;
            let pointsUsed = 0;
            let currentPoints = 0;

            scopedCustomers.forEach(c => {
                const ord = Number(c.completedOrders ?? c.totalOrders ?? c.orderCount ?? 0);
                const spent = Number(c.totalSpend ?? c.totalSpent ?? 0);
                const seg = c.behaviorGroupLabel || c.segment || (ord === 0 ? 'Chưa phát sinh giao dịch' : (ord === 1 ? 'Khách hàng mới' : (ord >= 4 ? 'Khách hàng thường xuyên' : 'Khách hàng mua lại')));
                if (!segMap[seg]) segMap[seg] = { segment: seg, count: 0, total_spent: 0, total_orders: 0, total_points: 0 };
                segMap[seg].count += 1;
                segMap[seg].total_spent += spent;
                segMap[seg].total_orders += ord;
                segMap[seg].total_points += Number(c.currentPoints ?? c.points ?? 0);

                if (ord > 0) activeInScopeCount += 1;
                if (ord === 1) firstTimeCount += 1;
                if (ord >= 2) repeatCount += 1;
                identifiedOrdersCount += ord;
                pointsEarned += Number(c.totalPointsEarned || 0);
                pointsUsed += Number(c.totalPointsUsed || 0);
                currentPoints += Number(c.currentPoints || 0);
            });
            const customerSegments = Object.values(segMap)
                .filter(s => s.count > 0 || BEHAVIOR_ORDER.includes(s.segment))
                .map(s => ({
                    ...s,
                    avg_spent: s.count > 0 ? Math.round(s.total_spent / s.count) : 0,
                    share_pct: scopedCustomers.length > 0 ? Number(((s.count / scopedCustomers.length) * 100).toFixed(1)) : 0
                }));

            // 4. Khuyến mãi: So sánh đơn có KM vs không KM + đối soát hao hụt kho
            const promoKey = (bi.promo_comparison && bi.promo_comparison[periodKey]) ? periodKey : 'month';
            const promoRows = this._filterRowsByScope((bi.promo_comparison || {})[promoKey] || [], scope);
            const promoAgg = promoRows.reduce((acc, r) => {
                acc.promo_orders += (r.promo_orders || 0);
                acc.promo_net_rev += (r.promo_net_rev || 0);
                acc.promo_discount += (r.promo_discount || 0);
                acc.promo_cogs += (r.promo_cogs || 0);
                acc.non_promo_orders += (r.non_promo_orders || 0);
                acc.non_promo_net_rev += (r.non_promo_net_rev || 0);
                acc.non_promo_cogs += (r.non_promo_cogs || 0);
                return acc;
            }, { promo_orders: 0, promo_net_rev: 0, promo_discount: 0, promo_cogs: 0, non_promo_orders: 0, non_promo_net_rev: 0, non_promo_cogs: 0 });
            promoAgg.promo_aov = promoAgg.promo_orders > 0 ? Math.round(promoAgg.promo_net_rev / promoAgg.promo_orders) : 0;
            promoAgg.non_promo_aov = promoAgg.non_promo_orders > 0 ? Math.round(promoAgg.non_promo_net_rev / promoAgg.non_promo_orders) : 0;
            promoAgg.promo_gross_profit = promoAgg.promo_net_rev - promoAgg.promo_cogs;
            promoAgg.non_promo_gross_profit = promoAgg.non_promo_net_rev - promoAgg.non_promo_cogs;
            promoAgg.promo_margin_pct = promoAgg.promo_net_rev > 0 ? Number(((promoAgg.promo_gross_profit / promoAgg.promo_net_rev) * 100).toFixed(1)) : 0;
            promoAgg.non_promo_margin_pct = promoAgg.non_promo_net_rev > 0 ? Number(((promoAgg.non_promo_gross_profit / promoAgg.non_promo_net_rev) * 100).toFixed(1)) : 0;
            const totalPromoGroupGp = promoAgg.promo_gross_profit + promoAgg.non_promo_gross_profit;
            promoAgg.total_gp_before_waste = totalPromoGroupGp;
            promoAgg.kpi_gross_profit = stats.summary?.grossProfit ?? totalPromoGroupGp;
            promoAgg.waste_reconciliation_diff = totalPromoGroupGp - promoAgg.kpi_gross_profit;

            if (typeof this.ensurePromotionsLoaded === 'function') {
                try { await this.ensurePromotionsLoaded(); } catch {}
            }
            const flashSalesConfigured = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASH_SALES) || '[]');
            const loyaltyTxns = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOYALTY_TRANSACTIONS) || '[]');

            // 5. Thời gian & Xu hướng: Chuỗi tháng, YoY, Thứ trong tuần (kèm TB/ngày), Heatmap, Năng suất nhân sự
            const monthlyScoped = this._filterRowsByScope(bi.monthly_series || [], scope);
            const monthAggMap = {};
            monthlyScoped.forEach(m => {
                if (!monthAggMap[m.month]) monthAggMap[m.month] = { month: m.month, orders: 0, net_revenue: 0, cogs: 0 };
                monthAggMap[m.month].orders += (m.orders || 0);
                monthAggMap[m.month].net_revenue += (m.net_revenue || 0);
                monthAggMap[m.month].cogs += (m.cogs || 0);
            });
            const monthlySeries = Object.values(monthAggMap).sort((a, b) => a.month.localeCompare(b.month));

            const yoyComparison = [];
            for (let mo = 1; mo <= 11; mo++) {
                const mm = String(mo).padStart(2, '0');
                const m25 = monthAggMap[`2025-${mm}`] || { orders: 0, net_revenue: 0 };
                const m26 = monthAggMap[`2026-${mm}`] || { orders: 0, net_revenue: 0 };
                const yoyPct = m25.net_revenue > 0 ? Number((((m26.net_revenue - m25.net_revenue) / m25.net_revenue) * 100).toFixed(1)) : null;
                yoyComparison.push({ month_num: mm, label: `T${mm}`, rev_2025: m25.net_revenue, rev_2026: m26.net_revenue, ord_2025: m25.orders, ord_2026: m26.orders, yoy_pct: yoyPct });
            }

            // Đếm số lần xuất hiện của từng thứ trong tháng anchor (11/2026: CN=5, T2=5, T3..T7=4)
            const anchorStr = bi.anchor_date || '2026-11-30';
            const [aY, aM] = anchorStr.split('-').map(Number);
            const daysInAnchorMonth = new Date(aY, aM, 0).getDate();
            const dowDayCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
            for (let day = 1; day <= daysInAnchorMonth; day++) {
                const jsDow = new Date(aY, aM - 1, day).getDay(); // 0=CN..6=T7
                const isoDow = jsDow === 0 ? 7 : jsDow;
                dowDayCounts[isoDow] += 1;
            }

            const dowScoped = this._filterRowsByScope(bi.dow_hour_nov || [], scope);
            const dowMap = {};
            const heatmapGrid = {};
            const DOW_NAMES = { 1: 'Thứ 2', 2: 'Thứ 3', 3: 'Thứ 4', 4: 'Thứ 5', 5: 'Thứ 6', 6: 'Thứ 7', 7: 'Chủ nhật' };
            for (let d = 1; d <= 7; d++) dowMap[d] = { dow: d, label: DOW_NAMES[d], days_in_month: dowDayCounts[d] || 4, orders: 0, net_revenue: 0 };
            dowScoped.forEach(r => {
                if (dowMap[r.dow]) {
                    dowMap[r.dow].orders += (r.orders || 0);
                    dowMap[r.dow].net_revenue += (r.net_revenue || 0);
                }
                const hk = `${r.dow}_${r.hour}`;
                if (!heatmapGrid[hk]) heatmapGrid[hk] = { dow: r.dow, hour: r.hour, orders: 0, net_revenue: 0 };
                heatmapGrid[hk].orders += (r.orders || 0);
                heatmapGrid[hk].net_revenue += (r.net_revenue || 0);
            });
            const dowDemand = Object.values(dowMap).map(d => ({
                ...d,
                avg_orders_per_day: d.days_in_month > 0 ? Number((d.orders / d.days_in_month).toFixed(1)) : 0,
                avg_rev_per_day: d.days_in_month > 0 ? Math.round(d.net_revenue / d.days_in_month) : 0
            }));

            // Năng suất nhân sự: kết hợp lịch ca chính thức (shifts) khi dữ liệu tổng hợp thiếu khung 16h–22h
            if (typeof this.ensureEmployeesLoaded === 'function') {
                try { await this.ensureEmployeesLoaded(); } catch {}
            }
            const shiftsAll = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');
            const scopedBranchCodes = new Set(
                (bi.branches || [])
                    .filter(b => (!scope.marketId || scope.marketId === 'all' || scope.marketId === 'ALL' || b.market_code === scope.marketId)
                        && (!scope.branchCode || scope.branchCode === 'all' || scope.branchCode === 'ALL' || b.code === scope.branchCode))
                    .map(b => b.code)
            );
            const scopedShifts = shiftsAll.filter(sh => scopedBranchCodes.has(sh.branch_code));
            const shiftDatesCount = new Set(scopedShifts.map(sh => sh.date)).size || 1;
            const scheduledHoursByHour = {};
            const parseTimeHours = (hhmm) => {
                if (!hhmm || !String(hhmm).includes(':')) return null;
                const [hh, mm] = String(hhmm).split(':').map(Number);
                return hh + (mm || 0) / 60;
            };
            scopedShifts.forEach(sh => {
                const st = parseTimeHours(sh.start_time);
                const en = parseTimeHours(sh.end_time);
                const hc = Number(sh.headcount_actual ?? sh.headcount_target ?? (Array.isArray(sh.assigned_staff) ? sh.assigned_staff.length : 0));
                if (st === null || en === null || hc <= 0) return;
                for (let hr = 6; hr <= 22; hr++) {
                    const overlap = Math.max(0, Math.min(en, hr + 1) - Math.max(st, hr));
                    if (overlap > 0) {
                        scheduledHoursByHour[hr] = (scheduledHoursByHour[hr] || 0) + (overlap * hc);
                    }
                }
            });

            const hourlyScoped = this._filterRowsByScope(bi.hourly_workload_nov || [], scope);
            const hrMap = {};
            hourlyScoped.forEach(h => {
                if (!hrMap[h.hour]) hrMap[h.hour] = { hour: h.hour, avg_orders: 0, avg_revenue: 0, avg_staff: 0, total_orders_nov: 0, total_revenue_nov: 0 };
                hrMap[h.hour].avg_orders += Number(h.avg_orders || 0);
                hrMap[h.hour].avg_revenue += Number(h.avg_revenue || 0);
                hrMap[h.hour].avg_staff += Number(h.avg_staff || 0);
                hrMap[h.hour].total_orders_nov += Number(h.total_orders_nov || 0);
                hrMap[h.hour].total_revenue_nov += Number(h.total_revenue_nov || 0);
            });
            const hourlyWorkload = Object.values(hrMap).sort((a, b) => a.hour - b.hour).map(h => {
                let staffHours = h.avg_staff;
                let staffSource = staffHours > 0 ? 'REPORTED' : 'NONE';
                if (staffHours <= 0 && scheduledHoursByHour[h.hour] > 0) {
                    staffHours = scheduledHoursByHour[h.hour] / shiftDatesCount;
                    staffSource = 'SCHEDULED';
                }
                const roundedStaff = Number(staffHours.toFixed(1));
                return {
                    ...h,
                    avg_orders: Number(h.avg_orders.toFixed(1)),
                    avg_revenue: Math.round(h.avg_revenue),
                    avg_staff: roundedStaff,
                    staff_source: staffSource,
                    orders_per_staff_hour: roundedStaff > 0 ? Number((h.avg_orders / roundedStaff).toFixed(2)) : null,
                    rev_per_staff_hour: roundedStaff > 0 ? Math.round(h.avg_revenue / roundedStaff) : null
                };
            });

            // Lọc danh mục nếu có & đánh dấu phạm vi dữ liệu nguồn
            const isScopedMarketOrBranch = Boolean((scope.marketId && scope.marketId !== 'all' && scope.marketId !== 'ALL') || (scope.branchCode && scope.branchCode !== 'all' && scope.branchCode !== 'ALL'));
            const isNonMonthPeriod = periodKey !== 'month';
            const catFilter = (scope.category && scope.category !== 'ALL') ? scope.category : 'ALL';
            const catRaw = bi.category_stats[periodKey] || bi.category_stats.month || [];
            const skusRaw = bi.sku_performance_nov || [];
            const skusFiltered = catFilter === 'ALL' ? skusRaw : skusRaw.filter(s => s.category === catFilter);
            const prodsRaw = bi.top_products_nov || [];
            const prodsFiltered = catFilter === 'ALL' ? prodsRaw : prodsRaw.filter(p => p.category === catFilter);

            return {
                stats,
                periodKey,
                periodLabel: stats.periodLabel,
                anchorDate: anchorStr,
                channels,
                fulfillments,
                markets,
                branches: stats.branchSummary,
                categories: catRaw,
                topProducts: prodsFiltered,
                skuPerformance: skusFiltered,
                topCombos: bi.top_combos_nov || [],
                topToppings: bi.top_toppings_nov || [],
                customersSummary: {
                    totalCustomers: scopedCustomers.length,
                    activeInScopeCount,
                    firstTimeCount,
                    repeatCount,
                    repeatRate: activeInScopeCount > 0 ? Number(((repeatCount / activeInScopeCount) * 100).toFixed(1)) : 0,
                    identifiedOrdersCount,
                    activeLoyaltyMembers: scopedCustomers.filter(c => Number(c.currentPoints || 0) > 0).length,
                    loyaltyPointsEarned: pointsEarned,
                    loyaltyPointsUsed: pointsUsed,
                    loyaltyCurrentPoints: currentPoints,
                    loyaltyRedeemCount: loyaltyTxns.filter(t => String(t.type || '').toUpperCase() === 'REDEEM').length,
                    segments: customerSegments
                },
                vouchers: bi.voucher_performance || [],
                promoComparison: promoAgg,
                flashSalesCount: bi.alerts_snapshot?.flash_sales_count || 0,
                flashSalesConfiguredCount: flashSalesConfigured.length,
                monthlySeries,
                yoyComparison,
                dowDemand,
                heatmapDowHour: Object.values(heatmapGrid),
                hourlyWorkload,
                calendarEvents: bi.calendar_events || [],
                weatherImpact: bi.weather_impact || [],
                dataScopeNotes: {
                    isScopedMarketOrBranch,
                    isNonMonthPeriod,
                    catalogIsChainNovOnly: isScopedMarketOrBranch || isNonMonthPeriod,
                    voucherIsChainCumulative: true
                }
            };
        },

        _initReveExcelSheet: function (workbook, sheetName, title, metaLine, headers) {
            const sh = workbook.addWorksheet(sheetName);
            const colCount = headers.length;
            const titleRow = sh.addRow([`RÊVE CAFÉ & TEA — ${title}`]);
            if (typeof sh.mergeCells === 'function') sh.mergeCells(1, 1, 1, colCount);
            if (titleRow) {
                titleRow.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
                titleRow.height = 28;
                titleRow.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
                if (typeof titleRow.getCell === 'function') {
                    for (let c = 1; c <= colCount; c++) {
                        titleRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                    }
                }
            }

            const metaRow = sh.addRow([metaLine]);
            if (typeof sh.mergeCells === 'function') sh.mergeCells(2, 1, 2, colCount);
            if (metaRow) {
                metaRow.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4A3B36' } };
                metaRow.height = 20;
                metaRow.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
                if (typeof metaRow.getCell === 'function') {
                    for (let c = 1; c <= colCount; c++) {
                        metaRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF5EE' } };
                    }
                }
            }

            sh.addRow([]);

            const headerRow = sh.addRow(headers);
            if (headerRow) {
                headerRow.height = 26;
                if (typeof headerRow.getCell === 'function') {
                    for (let c = 1; c <= colCount; c++) {
                        const cell = headerRow.getCell(c);
                        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
                        cell.border = {
                            top: { style: 'thin', color: { argb: 'FF6D1E22' } },
                            bottom: { style: 'medium', color: { argb: 'FF6D1E22' } },
                            left: { style: 'thin', color: { argb: 'FFA64449' } },
                            right: { style: 'thin', color: { argb: 'FFA64449' } }
                        };
                    }
                }
            }
            sh.views = [{ state: 'frozen', ySplit: 4 }];
            sh._headerRowIndex = 4;
            sh._colCount = colCount;
            return sh;
        },

        _finalizeReveExcelSheet: function (sh, opts = {}) {
            if (typeof sh.getColumn !== 'function' || typeof sh.getRow !== 'function') {
                return;
            }
            const colCount = sh._colCount || (sh.getRow(sh._headerRowIndex || 4).cellCount);
            const headerIdx = sh._headerRowIndex || 4;
            const lastRow = sh.rowCount;
            const filterEndRow = opts.hasTotalRow ? Math.max(headerIdx, lastRow - 1) : lastRow;
            if (!opts.noAutoFilter && lastRow > headerIdx) {
                sh.autoFilter = {
                    from: { row: headerIdx, column: 1 },
                    to: { row: filterEndRow, column: colCount }
                };
            }
            for (let c = 1; c <= colCount; c++) {
                let maxLen = 10;
                for (let r = headerIdx; r <= lastRow; r++) {
                    const cell = sh.getRow(r).getCell(c);
                    const val = cell.value;
                    if (val !== null && val !== undefined) {
                        const s = (val instanceof Date) ? 'dd/mm/yyyy' : String(val);
                        const len = s.length + (typeof val === 'number' ? 4 : 2);
                        if (len > maxLen) maxLen = len;
                    }
                }
                const minW = (opts.minWidths && opts.minWidths[c]) || 10;
                const maxW = (opts.maxWidths && opts.maxWidths[c]) || 44;
                sh.getColumn(c).width = Math.min(maxW, Math.max(minW, maxLen + 3));
            }
            if (opts.hasTotalRow && lastRow > headerIdx) {
                const totRow = sh.getRow(lastRow);
                totRow.height = 22;
                for (let c = 1; c <= colCount; c++) {
                    const cell = totRow.getCell(c);
                    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF2C1810' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF5EE' } };
                    cell.border = {
                        top: { style: 'thin', color: { argb: 'FF8C292E' } },
                        bottom: { style: 'double', color: { argb: 'FF8C292E' } }
                    };
                }
            }
        },

        exportReportsExcel: async function (dateRange = 'month', scope = {}, activeTab = 'all') {
            this._assertServiceAccess('FINANCE_BI', 'export');
            scope = this._enforceScope(scope);
            await simulateNetworkDelay(120);
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }
            const rep = await this.getReportsData(dateRange, scope);
            const s = rep.stats.summary;
            const periodKey = rep.stats.periodKey || dateRange || 'month';
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const pad2 = n => String(n).padStart(2, '0');
            const now = new Date();
            const exportedAtStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const scopeLabel = scope.branchCode && scope.branchCode !== 'all'
                ? `Chi nhánh ${scope.branchCode}`
                : (scope.marketId && scope.marketId !== 'all' ? `Thị trường ${scope.marketId}` : 'Toàn chuỗi (6 chi nhánh / 3 thị trường)');
            const fmtDateDdMmYyyy = (val) => {
                if (!val) return '-';
                const d = new Date(val);
                if (Number.isNaN(d.getTime())) return String(val);
                return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
            };
            const anchorDisplay = fmtDateDdMmYyyy(rep.anchorDate || '2026-11-30');
            const metaLine = `Kỳ báo cáo: ${rep.periodLabel} | Phạm vi: ${scopeLabel} | Người xuất: ${exporterName} | Ngày xuất: ${exportedAtStr} | Dữ liệu đến: ${anchorDisplay}`;
            const normalizeMarketName = (m) => {
                const str = String(m || '');
                if (str.includes('Hồ Chí Minh') || str === 'HCM' || str === 'TP.HCM') return 'TP.HCM';
                if (str.includes('Hà Nội') || str === 'HN') return 'Hà Nội';
                if (str.includes('Đà Nẵng') || str === 'DN') return 'Đà Nẵng';
                return str || '-';
            };
            const formatTextCell = (cell) => {
                cell.numFmt = '@';
                cell.alignment = { vertical: 'middle', horizontal: 'left' };
            };

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.lastModifiedBy = exporterName;
            workbook.created = now;

            const includeAll = activeTab === 'all';

            // SHEET 1: DOANH THU & ĐƠN HÀNG
            if (includeAll || activeTab === 'sales') {
                const sh1 = this._initReveExcelSheet(
                    workbook,
                    '1. Doanh Thu & Đơn Hàng',
                    'BÁO CÁO DOANH THU, GIÁ VỐN & ĐƠN HÀNG',
                    metaLine,
                    ['STT', 'Chỉ tiêu kinh doanh', 'Giá trị', 'Tỷ trọng / Diễn giải', 'Cơ sở tính toán']
                );
                const directCogs = Number(s.directCOGS ?? s.estimatedCOGS ?? 0);
                const totalCogs = Number(s.estimatedCOGS ?? directCogs);
                const wasteAdj = totalCogs - directCogs;
                const vatAndRefundAdj = Number(s.totalSubtotal || 0) - Number(s.totalDiscount || 0) - Number(s.refundedAmount || 0) - Number(s.totalRevenue || 0);
                const rows1 = [
                    [1, 'Doanh thu gộp (Tiền hàng niêm yết)', Number(s.totalSubtotal || 0), 'Giá bán niêm yết chưa trừ ưu đãi', 'Tổng tiền hàng theo đơn hoàn tất'],
                    [2, 'Giảm giá Voucher & Khuyến mãi', -Number(s.totalDiscount || 0), 'Ưu đãi áp dụng trên đơn hàng', 'Tổng giá trị giảm giá trong kỳ'],
                    [3, 'Hoàn tiền (Refund)', -Number(s.refundedAmount || 0), `${s.refundedOrders || 0} đơn phát sinh hoàn tiền`, 'Tổng số tiền hoàn trả khách hàng'],
                    [4, 'Thuế giá trị gia tăng (VAT) & điều chỉnh tách thuế', -vatAndRefundAdj, 'Phần VAT đã tách khỏi giá niêm yết', 'Doanh thu gộp - Giảm giá - Hoàn tiền - Doanh thu thuần'],
                    [5, 'Doanh thu thuần (Chưa gồm VAT)', Number(s.totalRevenue || 0), 1, 'Doanh thu thực nhận trước thuế'],
                    [6, 'Giá vốn hàng bán trực tiếp (Direct COGS)', directCogs, s.totalRevenue > 0 ? directCogs / s.totalRevenue : 0, 'Giá vốn xuất bán nguyên vật liệu trực tiếp'],
                    [7, 'Điều chỉnh hao hụt & chốt sổ kho', wasteAdj, s.totalRevenue > 0 ? wasteAdj / s.totalRevenue : 0, 'Chênh lệch hao hụt định kỳ & chốt sổ kỳ'],
                    [8, 'Tổng giá vốn tính lợi nhuận gộp', totalCogs, s.totalRevenue > 0 ? totalCogs / s.totalRevenue : 0, 'Giá vốn trực tiếp + Điều chỉnh hao hụt'],
                    [9, 'Lợi nhuận gộp', Number(s.grossProfit || 0), (Number(s.profitMargin || 0)) / 100, 'Doanh thu thuần - Tổng giá vốn'],
                    [10, 'Chi phí vận hành', Number(s.totalOpex || 0), s.hqOpex > 0 ? `Gồm chi nhánh và trụ sở chính (${s.hqOpex.toLocaleString('vi-VN')} đ)` : 'Chi phí tại chi nhánh', 'Tổng hợp chi phí vận hành trong kỳ'],
                    [11, 'Lợi nhuận sau chi phí vận hành (Trước thuế)', s.profitAfterOpex === null ? 'Không phân bổ' : Number(s.profitAfterOpex), s.operatingMargin !== null ? Number(s.operatingMargin) / 100 : 'Không phân bổ theo kỳ ngắn/kênh', 'Lợi nhuận gộp - Chi phí vận hành'],
                    [12, 'Số đơn hàng hoàn tất', Number(s.activeOrders || 0), 'Đơn giao thành công / hoàn tất', 'Tổng số đơn hoàn tất trong kỳ'],
                    [13, 'Số đơn hàng đã hủy', Number(s.cancelledOrdersCount || 0), 'Đơn hủy trong kỳ', 'Tổng số đơn hủy trong kỳ'],
                    [14, 'Tỷ lệ hủy đơn', (Number(s.cancelRatePct || 0)) / 100, 'Đơn hủy / Tổng đơn phát sinh', 'Số đơn hủy chia tổng số đơn'],
                    [15, 'Giá trị đơn hàng trung bình', Number(s.aov || 0), 'VNĐ / đơn hoàn tất', 'Doanh thu thuần chia số đơn hoàn tất']
                ];
                rows1.forEach(item => {
                    const r = sh1.addRow(item);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).alignment = { wrapText: true, vertical: 'middle' };
                    r.getCell(5).alignment = { wrapText: true, vertical: 'middle' };
                    if (typeof item[2] === 'number') {
                        r.getCell(3).numFmt = item[0] === 14 ? '0.0%' : '#,##0';
                        r.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
                    }
                    if (typeof item[3] === 'number') {
                        r.getCell(4).numFmt = '0.0%';
                        r.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
                    } else {
                        r.getCell(4).alignment = { wrapText: true, vertical: 'middle' };
                    }
                    if ([5, 8, 9, 11].includes(item[0])) {
                        r.font = { name: 'Calibri', size: 11, bold: true };
                    }
                });
                this._finalizeReveExcelSheet(sh1, { minWidths: { 1: 6, 2: 40, 3: 20, 4: 28, 5: 42 } });
            }

            // SHEET 2: SẢN PHẨM & DANH MỤC
            if (includeAll || activeTab === 'catalog') {
                const sh2 = this._initReveExcelSheet(
                    workbook,
                    '2. Sản Phẩm & Danh Mục',
                    'BÁO CÁO SẢN PHẨM, QUY CÁCH & DANH MỤC (THÁNG 11/2026)',
                    metaLine,
                    ['STT', 'Mã SKU', 'Tên sản phẩm', 'Quy cách', 'Danh mục', 'Số lượng bán', 'Doanh thu gộp (đ)', 'Doanh thu thuần ước tính (đ)', 'Giá vốn (đ)', 'Lợi nhuận gộp (đ)', 'Biên lợi nhuận (%)']
                );
                let totQty = 0, totGross = 0, totNet = 0, totCogs = 0, totGp = 0;
                const netRatio = Number(s.totalSubtotal || 0) > 0 ? Number(s.totalRevenue || 0) / Number(s.totalSubtotal || 1) : 1;
                rep.skuPerformance.forEach((sku, idx) => {
                    const qty = Number(sku.qty || 0);
                    const gross = Number(sku.gross_sales || 0);
                    const netEst = Math.round(gross * netRatio);
                    const cogs = Number(sku.cogs || 0);
                    const gp = netEst - cogs;
                    const margin = netEst > 0 ? gp / netEst : 0;
                    totQty += qty; totGross += gross; totNet += netEst; totCogs += cogs; totGp += gp;
                    const spec = sku.size_code && sku.size_code !== '-' ? sku.size_code : (sku.display_label || 'Tiêu chuẩn');
                    const r = sh2.addRow([idx + 1, String(sku.sku_code || ''), sku.product_name || '', spec, sku.category || '', qty, gross, netEst, cogs, gp, margin]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    formatTextCell(r.getCell(2));
                    r.getCell(3).alignment = { wrapText: true, vertical: 'middle' };
                    r.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
                    [6, 7, 8, 9, 10].forEach(c => {
                        r.getCell(c).numFmt = '#,##0';
                        r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
                    });
                    r.getCell(11).numFmt = '0.0%';
                    r.getCell(11).alignment = { horizontal: 'right', vertical: 'middle' };
                });
                const totRow2 = sh2.addRow(['', 'TỔNG CỘNG', `${rep.skuPerformance.length} SKU (Không cộng trùng Combo/Topping)`, '', '', totQty, totGross, totNet, totCogs, totGp, totNet > 0 ? totGp / totNet : 0]);
                [6, 7, 8, 9, 10].forEach(c => {
                    totRow2.getCell(c).numFmt = '#,##0';
                    totRow2.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
                });
                totRow2.getCell(11).numFmt = '0.0%';
                totRow2.getCell(11).alignment = { horizontal: 'right', vertical: 'middle' };

                // Bổ sung tóm tắt theo danh mục
                if (Array.isArray(rep.categories) && rep.categories.length > 0) {
                    sh2.addRow([]);
                    const catTitle = sh2.addRow(['', 'THỐNG KÊ THEO DANH MỤC SẢN PHẨM', '', '', '', 'Số lượng', 'Doanh thu thuần (đ)', 'Giá vốn (đ)', 'Lợi nhuận gộp (đ)', 'Biên lợi nhuận (%)', '']);
                    catTitle.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF8C292E' } };
                    rep.categories.forEach((c, ci) => {
                        const cRev = Number(c.net_revenue || 0);
                        const cCogs = Number(c.cogs || 0);
                        const cGp = Number(c.gross_profit ?? (cRev - cCogs));
                        const cr = sh2.addRow([ci + 1, '', c.category || c.name || '', '', '', Number(c.qty || c.items_sold || 0), cRev, cCogs, cGp, cRev > 0 ? cGp / cRev : 0, '']);
                        [6, 7, 8, 9].forEach(col => { cr.getCell(col).numFmt = '#,##0'; cr.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                        cr.getCell(10).numFmt = '0.0%'; cr.getCell(10).alignment = { horizontal: 'right', vertical: 'middle' };
                    });
                }
                this._finalizeReveExcelSheet(sh2, { hasTotalRow: false, minWidths: { 1: 6, 2: 16, 3: 30, 4: 12, 5: 18 } });
            }

            // SHEET 3: THỊ TRƯỜNG & CHI NHÁNH
            if (includeAll || activeTab === 'markets') {
                const sh3 = this._initReveExcelSheet(
                    workbook,
                    '3. Thị Trường & Chi Nhánh',
                    'BÁO CÁO HIỆU QUẢ THỊ TRƯỜNG & CHI NHÁNH',
                    metaLine,
                    ['STT', 'Mã chi nhánh', 'Tên chi nhánh', 'Thị trường', 'Ngày khai trương', 'Số tháng', 'Đơn hoàn tất', 'Doanh thu thuần (đ)', 'Lợi nhuận gộp (đ)', 'Chi phí vận hành (đ)', 'Lợi nhuận sau chi phí (đ)', 'Biên lợi nhuận (%)', 'Tăng trưởng so với tháng trước (%)']
                );
                let totOrd = 0, totRev = 0, totGp = 0, totBranchOpex = 0, totBranchProfit = 0;
                rep.branches.forEach((b, idx) => {
                    const ord = Number(b.completed_orders || 0);
                    const rev = Number(b.net_revenue || 0);
                    const gp = Number(b.gross_profit || 0);
                    const opex = Number(b.opex || 0);
                    const pAfter = b.profit_after_opex !== null && b.profit_after_opex !== undefined ? Number(b.profit_after_opex) : (gp - opex);
                    const margin = rev > 0 ? pAfter / rev : 0;
                    const mom = (b.mom_growth_pct !== null && b.mom_growth_pct !== undefined && b.mom_growth_pct !== '-') ? Number(b.mom_growth_pct) / 100 : '-';
                    totOrd += ord; totRev += rev; totGp += gp; totBranchOpex += opex; totBranchProfit += pAfter;
                    const r = sh3.addRow([idx + 1, String(b.branch_code || ''), b.branch_name || '', normalizeMarketName(b.market_name), fmtDateDdMmYyyy(b.opened_at), Number(b.active_months || 1), ord, rev, gp, opex, pAfter, margin, mom]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    formatTextCell(r.getCell(2));
                    r.getCell(5).alignment = { horizontal: 'center', vertical: 'middle' };
                    [6, 7, 8, 9, 10, 11].forEach(c => { r.getCell(c).numFmt = '#,##0'; r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
                    r.getCell(12).numFmt = '0.0%'; r.getCell(12).alignment = { horizontal: 'right', vertical: 'middle' };
                    if (typeof mom === 'number') {
                        r.getCell(13).numFmt = '+0.0%;-0.0%;0.0%';
                        r.getCell(13).alignment = { horizontal: 'right', vertical: 'middle' };
                    } else {
                        r.getCell(13).alignment = { horizontal: 'center', vertical: 'middle' };
                    }
                });
                const hqOpex = Number(s.hqOpex || 0);
                if (hqOpex > 0) {
                    const hqRow = sh3.addRow(['', 'HQ', 'Chi phí vận hành Trụ sở chính (Không phân bổ theo chi nhánh)', 'Toàn chuỗi', '-', '-', 0, 0, 0, hqOpex, -hqOpex, '-', '-']);
                    [10, 11].forEach(c => { hqRow.getCell(c).numFmt = '#,##0'; hqRow.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
                }
                const chainOpex = totBranchOpex + hqOpex;
                const chainProfit = totGp - chainOpex;
                const totRow3 = sh3.addRow(['', 'TỔNG', 'Tổng cộng toàn phạm vi xuất', '', '', '', totOrd, totRev, totGp, chainOpex, chainProfit, totRev > 0 ? chainProfit / totRev : 0, '-']);
                [7, 8, 9, 10, 11].forEach(c => { totRow3.getCell(c).numFmt = '#,##0'; totRow3.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' }; });
                totRow3.getCell(12).numFmt = '0.0%'; totRow3.getCell(12).alignment = { horizontal: 'right', vertical: 'middle' };
                this._finalizeReveExcelSheet(sh3, { hasTotalRow: true, minWidths: { 1: 6, 2: 12, 3: 28, 4: 12, 5: 16 } });
            }

            // SHEET 4: KÊNH BÁN, NHẬN HÀNG & KHÁCH HÀNG
            if (includeAll || activeTab === 'channels') {
                const sh4 = this._initReveExcelSheet(
                    workbook,
                    '4. Kênh Bán & Khách Hàng',
                    'BÁO CÁO KÊNH BÁN, HÌNH THỨC NHẬN HÀNG & KHÁCH HÀNG',
                    metaLine,
                    ['STT', 'Nhóm phân tích', 'Tên kênh / Hình thức nhận hàng', 'Số đơn hàng', 'Tỷ trọng số đơn (%)', 'Doanh thu thuần (đ)', 'Tỷ trọng doanh thu (%)', 'Giá trị đơn trung bình (đ)']
                );
                const chTotOrd = rep.channels.reduce((a, c) => a + Number(c.orders || 0), 0);
                const chTotRev = rep.channels.reduce((a, c) => a + Number(c.net_revenue || 0), 0);
                rep.channels.forEach((c, idx) => {
                    const ord = Number(c.orders || 0);
                    const rev = Number(c.net_revenue || 0);
                    const r = sh4.addRow([idx + 1, '1. Kênh bán hàng', c.channel_name || '', ord, chTotOrd > 0 ? ord / chTotOrd : 0, rev, chTotRev > 0 ? rev / chTotRev : 0, Number(c.aov || 0)]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(3).alignment = { wrapText: true, vertical: 'middle' };
                    [4, 6, 8].forEach(col => { r.getCell(col).numFmt = '#,##0'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                    [5, 7].forEach(col => { r.getCell(col).numFmt = '0.0%'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                });
                const chSumRow = sh4.addRow(['', 'Tổng nhóm Kênh bán', 'Cộng toàn bộ kênh bán trong kỳ', chTotOrd, 1, chTotRev, 1, chTotOrd > 0 ? Math.round(chTotRev / chTotOrd) : 0]);
                chSumRow.font = { name: 'Calibri', size: 11, bold: true };
                [4, 6, 8].forEach(col => { chSumRow.getCell(col).numFmt = '#,##0'; chSumRow.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                [5, 7].forEach(col => { chSumRow.getCell(col).numFmt = '0.0%'; chSumRow.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });

                const fTotOrd = rep.fulfillments.reduce((a, f) => a + Number(f.orders || 0), 0);
                const fTotRev = rep.fulfillments.reduce((a, f) => a + Number(f.net_revenue || 0), 0);
                rep.fulfillments.forEach((f, idx) => {
                    const ord = Number(f.orders || 0);
                    const rev = Number(f.net_revenue || 0);
                    const r = sh4.addRow([idx + 1, '2. Hình thức nhận hàng', `${f.label || ''} (${f.channel || ''})`, ord, fTotOrd > 0 ? ord / fTotOrd : 0, rev, fTotRev > 0 ? rev / fTotRev : 0, Number(f.aov || 0)]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(3).alignment = { wrapText: true, vertical: 'middle' };
                    [4, 6, 8].forEach(col => { r.getCell(col).numFmt = '#,##0'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                    [5, 7].forEach(col => { r.getCell(col).numFmt = '0.0%'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                });
                const fSumRow = sh4.addRow(['', 'Tổng nhóm Nhận hàng', 'Không cộng trùng với nhóm Kênh bán', fTotOrd, 1, fTotRev, 1, fTotOrd > 0 ? Math.round(fTotRev / fTotOrd) : 0]);
                fSumRow.font = { name: 'Calibri', size: 11, bold: true };
                [4, 6, 8].forEach(col => { fSumRow.getCell(col).numFmt = '#,##0'; fSumRow.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                [5, 7].forEach(col => { fSumRow.getCell(col).numFmt = '0.0%'; fSumRow.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });

                if (rep.customersSummary) {
                    sh4.addRow([]);
                    const cuHdr = sh4.addRow(['', '3. Tổng quan khách hàng', 'Chỉ số định danh toàn chuỗi', Number(rep.customersSummary.totalCustomers || 0), '', Number(rep.customersSummary.activeLoyaltyMembers || 0), '', '']);
                    cuHdr.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF8C292E' } };
                    cuHdr.getCell(4).numFmt = '#,##0';
                    cuHdr.getCell(6).numFmt = '#,##0';
                }
                this._finalizeReveExcelSheet(sh4, { minWidths: { 1: 6, 2: 24, 3: 36, 4: 14, 5: 18, 6: 20, 7: 18, 8: 22 } });
            }

            // SHEET 5: KHUYẾN MÃI & VOUCHER
            if (includeAll || activeTab === 'promos') {
                const sh5 = this._initReveExcelSheet(
                    workbook,
                    '5. Khuyến Mãi & Voucher',
                    'BÁO CÁO KHUYẾN MÃI & VOUCHER (LŨY KẾ LỊCH SỬ VS TRONG KỲ)',
                    metaLine,
                    ['STT', 'Mã voucher', 'Tên chương trình', 'Loại ưu đãi', 'Giá trị ưu đãi', 'Lượt dùng ghi nhận', 'Tổng giảm giá (đ)', 'Phạm vi dữ liệu & Ghi chú đối soát']
                );
                const mapPromoType = (t) => {
                    if (t === 'PERCENT' || t === 'PERCENTAGE') return 'Phần trăm';
                    if (t === 'FIXED' || t === 'FIXED_AMOUNT') return 'Giảm tiền mặt';
                    if (t === 'FREESHIP' || t === 'FREE_SHIPPING') return 'Miễn phí giao hàng';
                    return t || '-';
                };
                let totPromoUse = 0, totPromoDisc = 0;
                rep.vouchers.forEach((v, idx) => {
                    const useCnt = Number(v.usage_count || 0);
                    const discAmt = Number(v.total_discount_given || 0);
                    totPromoUse += useCnt;
                    totPromoDisc += discAmt;
                    const note = v.code === 'CHAOBANMOI'
                        ? 'Số liệu lũy kế 24 tháng (đã vượt giới hạn 10.000 lượt — đang chờ đối soát DB-QA-02)'
                        : 'Số liệu lũy kế toàn thời gian (không tách riêng theo tháng)';
                    const isPct = v.discount_type === 'PERCENT' || v.discount_type === 'PERCENTAGE';
                    const valCell = isPct ? Number(v.discount_value || 0) / 100 : Number(v.discount_value || 0);
                    const r = sh5.addRow([idx + 1, String(v.code || ''), v.name || '', mapPromoType(v.discount_type), valCell, useCnt, discAmt, note]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    formatTextCell(r.getCell(2));
                    r.getCell(3).alignment = { wrapText: true, vertical: 'middle' };
                    r.getCell(5).numFmt = isPct ? '0.0%' : '#,##0';
                    r.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
                    [6, 7].forEach(col => { r.getCell(col).numFmt = '#,##0'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                    r.getCell(8).alignment = { wrapText: true, vertical: 'middle' };
                });
                const totRow5 = sh5.addRow(['', 'LŨY KẾ', 'Tổng cộng các mã khuyến mãi lũy kế', '', '', totPromoUse, totPromoDisc, `Đối chiếu giảm giá riêng kỳ ${rep.periodLabel} (Sheet 1): ${Number(s.totalDiscount || 0).toLocaleString('vi-VN')} đ`]);
                [6, 7].forEach(col => { totRow5.getCell(col).numFmt = '#,##0'; totRow5.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                totRow5.getCell(8).alignment = { wrapText: true, vertical: 'middle' };
                this._finalizeReveExcelSheet(sh5, { hasTotalRow: true, minWidths: { 1: 6, 2: 16, 3: 32, 4: 18, 5: 16, 6: 18, 7: 20, 8: 44 } });
            }

            // SHEET 6: THỜI GIAN & XU HƯỚNG
            if (includeAll || activeTab === 'trends') {
                const sh6 = this._initReveExcelSheet(
                    workbook,
                    '6. Thời Gian & Xu Hướng',
                    'BÁO CÁO XU HƯỚNG 24 THÁNG (12/2024 – 11/2026)',
                    `${metaLine} | Lưu ý: Xu hướng 24 tháng dùng Giá vốn bán hàng trực tiếp (Direct COGS)`,
                    ['STT', 'Tháng (mm/yyyy)', 'Đơn hoàn tất', 'Doanh thu thuần (đ)', 'Giá vốn bán hàng trực tiếp (đ)', 'Lợi nhuận gộp bán hàng (đ)', 'Biên lợi nhuận (%)', 'Tăng trưởng so với tháng trước (%)', 'So với cùng kỳ năm trước (%)']
                );
                const byMonthMap = new Map();
                rep.monthlySeries.forEach(m => byMonthMap.set(m.month, m));
                let totTrendOrd = 0, totTrendRev = 0, totTrendCogs = 0, totTrendGp = 0;
                rep.monthlySeries.forEach((m, idx) => {
                    const parts = String(m.month || '').split('-');
                    const mmYyyy = parts.length === 2 ? `${parts[1]}/${parts[0]}` : m.month;
                    const ord = Number(m.orders || 0);
                    const rev = Number(m.net_revenue || 0);
                    const cogs = Number(m.cogs || 0);
                    const gp = rev - cogs;
                    const margin = rev > 0 ? gp / rev : 0;
                    const prev = idx > 0 ? rep.monthlySeries[idx - 1] : null;
                    const momPct = (prev && Number(prev.net_revenue || 0) > 0) ? (rev - Number(prev.net_revenue)) / Number(prev.net_revenue) : '-';
                    const prevYearKey = parts.length === 2 ? `${Number(parts[0]) - 1}-${parts[1]}` : '';
                    const prevYear = prevYearKey ? byMonthMap.get(prevYearKey) : null;
                    const yoyPct = (prevYear && Number(prevYear.net_revenue || 0) > 0) ? (rev - Number(prevYear.net_revenue)) / Number(prevYear.net_revenue) : '-';
                    totTrendOrd += ord; totTrendRev += rev; totTrendCogs += cogs; totTrendGp += gp;

                    const r = sh6.addRow([idx + 1, mmYyyy, ord, rev, cogs, gp, margin, momPct, yoyPct]);
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    formatTextCell(r.getCell(2));
                    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
                    [3, 4, 5, 6].forEach(col => { r.getCell(col).numFmt = '#,##0'; r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                    r.getCell(7).numFmt = '0.0%'; r.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
                    [8, 9].forEach((col, ci) => {
                        const v = ci === 0 ? momPct : yoyPct;
                        if (typeof v === 'number') {
                            r.getCell(col).numFmt = '+0.0%;-0.0%;0.0%';
                            r.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' };
                        } else {
                            r.getCell(col).alignment = { horizontal: 'center', vertical: 'middle' };
                        }
                    });
                });
                const totRow6 = sh6.addRow(['', 'TỔNG 24 THÁNG', totTrendOrd, totTrendRev, totTrendCogs, totTrendGp, totTrendRev > 0 ? totTrendGp / totTrendRev : 0, '-', '-']);
                [3, 4, 5, 6].forEach(col => { totRow6.getCell(col).numFmt = '#,##0'; totRow6.getCell(col).alignment = { horizontal: 'right', vertical: 'middle' }; });
                totRow6.getCell(7).numFmt = '0.0%'; totRow6.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
                this._finalizeReveExcelSheet(sh6, { hasTotalRow: true, minWidths: { 1: 6, 2: 16, 3: 14, 4: 20, 5: 24, 6: 22, 7: 16, 8: 26, 9: 24 } });
            }

            const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
            const fileName = `REVE_BaoCaoKinhDoanh_${stamp}.xlsx`;
            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            this.logActivity({
                actionType: 'EXPORT_REPORTS_EXCEL',
                actionDesc: `Xuất báo cáo kinh doanh Excel (${activeTab} — ${rep.periodLabel})`,
                targetType: 'REPORT',
                targetName: fileName,
                result: 'TRIGGERED_DOWNLOAD'
            });
            return { success: true, fileName, workbookSheets: workbook.worksheets.length, workbook };
        },

        DSS_RULES_CONFIG: [
            { ruleCode: 'RULE-BR-01', group: 'BRANCH_EFFICIENCY', groupLabel: '1. Hiệu quả chi nhánh', name: 'Chi nhánh có tỷ lệ OPEX/Doanh thu cao hoặc biên LN sau OPEX thấp', metric: 'Biên LN sau OPEX & OPEX/DTT', threshold: 'Biên LN sau OPEX < 15% hoặc OPEX/DTT > 55%', scope: 'Chi nhánh có dữ liệu P&L kỳ tháng/quý/năm', minDataCondition: 'net_revenue > 0 && opex > 0', priority: 'HIGH', nature: 'RULE_BASED_FINDING', recommendation: 'Kiểm tra chi phí mặt bằng, định biên nhân sự ca và tỷ trọng doanh thu theo khung giờ; không đề xuất đóng cửa hay cắt giảm nhân sự chỉ từ 1 KPI.' },
            { ruleCode: 'RULE-BR-02', group: 'BRANCH_EFFICIENCY', groupLabel: '1. Hiệu quả chi nhánh', name: 'Tăng trưởng doanh thu âm so với kỳ trước (MoM < -3%)', metric: 'Tăng trưởng MoM (%)', threshold: 'MoM < -3%', scope: 'Chi nhánh so với tháng liền trước (đối chiếu số ngày trong tháng)', minDataCondition: 'mom_growth_pct !== null', priority: 'MEDIUM', nature: 'CALCULATED_FROM_DATA', recommendation: 'Đối chiếu số ngày phục vụ giữa 2 tháng (T11 có 30 ngày vs T10 có 31 ngày) và kiểm tra lượng đơn theo kênh POS/Website.' },
            { ruleCode: 'RULE-PD-01', group: 'PRODUCT_CATALOG', groupLabel: '2. Danh mục sản phẩm', name: 'Sản phẩm bán nhiều nhưng biên lợi nhuận thấp hơn trung vị danh mục', metric: 'Sản lượng & Lợi nhuận gộp đơn vị', threshold: 'SL >= trung vị danh mục && LN đơn vị < trung vị danh mục', scope: 'Trong cùng danh mục (không so sánh chéo đồ uống với hàng đóng gói)', minDataCondition: 'qty > 0 && net_revenue > 0', priority: 'MEDIUM', nature: 'RULE_BASED_FINDING', recommendation: 'Xem xét lại định lượng công thức (BOM), giá vốn nguyên liệu hoặc tỷ trọng size bán ra; không tự động ngừng kinh doanh.' },
            { ruleCode: 'RULE-PD-02', group: 'PRODUCT_CATALOG', groupLabel: '2. Danh mục sản phẩm', name: 'Sản phẩm lợi nhuận đơn vị cao nhưng sản lượng còn thấp (Cơ hội)', metric: 'SL bán & LN gộp/đơn vị', threshold: 'SL < trung vị && LN đơn vị >= trung vị', scope: 'Trong cùng danh mục', minDataCondition: 'qty > 0', priority: 'LOW', nature: 'RULE_BASED_FINDING', recommendation: 'Thử nghiệm giới thiệu nổi bật trên menu POS/Website hoặc ghép vào Combo.' },
            { ruleCode: 'RULE-PR-01', group: 'PRICING', groupLabel: '3. Giá bán', name: 'Kiểm tra chênh lệch giá giữa thị trường/kênh & cảnh báo bán dưới giá vốn', metric: 'Giá bán vs Giá vốn tham chiếu', threshold: 'Giá bán < Giá vốn (cảnh báo) hoặc chênh lệch thị trường/kênh', scope: 'Bảng giá đa thị trường (HCM, HN, DN) x (POS, Website)', minDataCondition: 'pricing_master loaded && unit_cost > 0', priority: 'HIGH', nature: 'CALCULATED_FROM_DATA', recommendation: 'Rà soát ngay nếu có SKU giá bán thấp hơn giá vốn; không tự ý tăng giá chỉ vì thị trường khác đang bán cao hơn.' },
            { ruleCode: 'RULE-PM-01', group: 'PROMOTIONS', groupLabel: '4. Khuyến mãi', name: 'Voucher có lượt sử dụng thấp hoặc bằng 0', metric: 'Lượt dùng CONFIRMED & Giá trị giảm', threshold: 'usage_count === 0', scope: 'Danh sách Voucher V2', minDataCondition: 'vouchers.length > 0', priority: 'MEDIUM', nature: 'CALCULATED_FROM_DATA', recommendation: 'Rà soát điều kiện áp dụng, kênh hỗ trợ hoặc thời hạn của voucher; không tự thay đổi chính sách ưu đãi.' },
            { ruleCode: 'RULE-CU-01', group: 'CUSTOMERS', groupLabel: '5. Khách hàng', name: 'Nhóm khách hàng lâu chưa quay lại hoặc tần suất 1 lần', metric: 'Phân khúc FE-05D (Ngủ đông / Mới)', threshold: 'Tỷ trọng nhóm Ngủ đông >= 15% hoặc khách mới', scope: '600 khách hàng CRM có định danh (không hạng thẻ, không suy diễn sở thích)', minDataCondition: 'customers.length > 0', priority: 'MEDIUM', nature: 'RULE_BASED_FINDING', recommendation: 'Xem xét chương trình chăm sóc khách hàng quay lại và khuyến khích giao dịch thứ hai; không tự gửi tin nhắn/tạo voucher.' },
            { ruleCode: 'RULE-IV-01', group: 'INVENTORY_SUPPLIERS', groupLabel: '6. Tồn kho & Nhà cung cấp', name: 'Nguyên vật liệu dưới định mức tối thiểu hoặc lô sắp hết hạn', metric: 'Tồn khả dụng vs Định mức & Hạn sử dụng', threshold: 'available_qty <= min_stock_threshold hoặc days_until_expiry <= 15', scope: 'Tồn kho 6 chi nhánh & Lô hàng (FEFO)', minDataCondition: 'inventory.length > 0', priority: 'HIGH', nature: 'CALCULATED_FROM_DATA', recommendation: 'Ưu tiên xuất kho theo nguyên tắc FEFO cho lô cận hạn và kiểm tra kế hoạch đặt hàng với NCC; không tự tạo phiếu nhập hoặc điều chuyển.' },
            { ruleCode: 'RULE-HR-01', group: 'WORKFORCE_SHIFTS', groupLabel: '7. Nhân sự & Ca làm việc', name: 'Khung giờ cao điểm có mật độ đơn/giờ công cao tương đối', metric: 'Đơn / giờ công (orders_per_staff_hour)', threshold: 'orders_per_staff_hour >= 1.8 hoặc thuộc Top giờ cao điểm', scope: 'Khung giờ 06:00–22:00 T11/2026', minDataCondition: 'hourly_workload.length > 0 && avg_staff > 0', priority: 'MEDIUM', nature: 'RULE_BASED_FINDING', recommendation: 'Xem xét điều chỉnh phân ca gối đầu qua khung giờ cao điểm tại FE-05J; không mặc định ít nhân viên là thiếu nhân sự.' },
            { ruleCode: 'RULE-SE-01', group: 'SEASONALITY_MARKETS', groupLabel: '8. Mùa vụ & Thị trường', name: 'Giai đoạn cao điểm mùa vụ / sự kiện sắp tới', metric: 'Đơn TB/ngày sự kiện vs ngày thường', threshold: 'Sự kiện có avg_orders_day > trung bình chuỗi', scope: '13 sự kiện lịch kinh doanh (2024–2026) & Thời tiết 3 thị trường', minDataCondition: 'events.length > 0', priority: 'HIGH', nature: 'ASSUMPTION_TO_VERIFY', recommendation: 'Chuẩn bị kế hoạch nguyên vật liệu và lịch ca dự phòng; không khẳng định quan hệ nhân quả từ tương quan thời tiết.' }
        ],

        getDecisionSupportData: async function (scope = {}, filters = {}) {
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const period = filters.period || 'month';
            const rep = await this.getReportsData(period, scope);
            const scopedHourly = this._filterRowsByScope(bi.hourly_workload_nov || [], scope);

            // 1. Tổng hợp mật độ theo giờ (06:00 - 22:00) dùng chung nguồn với Tab Thời gian & xu hướng
            const hourlySeries = (rep.hourlyWorkload || []).map(h => ({
                ...h,
                label: `${String(h.hour).padStart(2, '0')}:00`
            }));

            const sortedByOrders = [...hourlySeries].sort((a, b) => b.avg_orders - a.avg_orders);
            const peakHour = sortedByOrders[0] || { label: '08:00', avg_orders: 0, avg_revenue: 0, orders_per_staff_hour: 0 };
            const offPeakHour = sortedByOrders.filter(x => x.hour >= 7 && x.hour <= 21).slice(-1)[0] || sortedByOrders[sortedByOrders.length - 1] || { label: '22:00', avg_orders: 0, avg_revenue: 0 };

            // 2. Phân tích khung giờ vàng theo chi nhánh
            const branchMetaMap = {};
            (bi.branches || []).forEach(b => { branchMetaMap[b.code] = b; });
            const byBranchRaw = {};
            scopedHourly.forEach(h => {
                if (!byBranchRaw[h.branch_code]) byBranchRaw[h.branch_code] = [];
                byBranchRaw[h.branch_code].push(h);
            });
            const branchPeaks = Object.keys(byBranchRaw).sort().map(code => {
                const list = byBranchRaw[code];
                const sorted = [...list].sort((a, b) => b.avg_orders - a.avg_orders);
                const top3 = sorted.slice(0, 3).map(x => `${String(x.hour).padStart(2, '0')}h (${x.avg_orders} đ/ngày)`).join(', ');
                const low = [...list].filter(x => x.hour >= 8 && x.hour <= 20).sort((a, b) => a.avg_orders - b.avg_orders)[0];
                const meta = branchMetaMap[code] || {};
                return {
                    branch_code: code,
                    branch_name: meta.name || code,
                    market_code: meta.market_code || '',
                    avg_daily_orders: Number(list.reduce((s, x) => s + Number(x.avg_orders || 0), 0).toFixed(1)),
                    top_peak_hours: top3,
                    peak_hour_revenue: sorted[0] ? sorted[0].avg_revenue : 0,
                    offpeak_hour: low ? `${String(low.hour).padStart(2, '0')}:00 (${low.avg_orders} đ/ngày)` : '—',
                    staffing_suggestion: low ? `Xem xét gối ca khung ${String(sorted[0]?.hour || 8).padStart(2, '0')}h; kích cầu khung ${String(low.hour).padStart(2, '0')}:00.` : 'Duy trì phân ca.'
                };
            });

            // 3. Thời tiết & Mùa vụ
            let targetMarket = scope.marketId && scope.marketId !== 'all' ? scope.marketId : null;
            if (!targetMarket && scope.branchCode && scope.branchCode !== 'all') {
                targetMarket = (branchMetaMap[scope.branchCode] || {}).market_code || null;
            }
            const weatherList = (bi.weather_impact || []).filter(w => !targetMarket || w.market_code === targetMarket);
            const eventsList = (bi.calendar_events || []).filter(e => !targetMarket || e.market_code === 'ALL' || e.market_code === targetMarket);

            // 4. Ma trận 2 chiều Danh mục sản phẩm (trong cùng danh mục)
            const prodsByCat = {};
            (rep.topProducts || []).forEach(p => {
                const unitGp = p.qty > 0 ? Math.round((p.gross_profit || 0) / p.qty) : 0;
                if (!prodsByCat[p.category]) prodsByCat[p.category] = [];
                prodsByCat[p.category].push({ ...p, unit_gp: unitGp });
            });
            const productMatrix = [];
            Object.keys(prodsByCat).forEach(cat => {
                const arr = prodsByCat[cat];
                const sortedQty = [...arr].sort((a, b) => a.qty - b.qty);
                const sortedGp = [...arr].sort((a, b) => a.unit_gp - b.unit_gp);
                const medQty = sortedQty[Math.floor(sortedQty.length / 2)]?.qty || 0;
                const medGp = sortedGp[Math.floor(sortedGp.length / 2)]?.unit_gp || 0;
                arr.forEach(p => {
                    const highPop = p.qty >= medQty;
                    const highGp = p.unit_gp >= medGp;
                    let quadrant = 'Bán ít, LN đơn vị thấp';
                    if (highPop && highGp) quadrant = 'Bán nhiều, LN đơn vị cao';
                    else if (highPop && !highGp) quadrant = 'Bán nhiều, LN đơn vị thấp';
                    else if (!highPop && highGp) quadrant = 'Bán ít, LN đơn vị cao';
                    productMatrix.push({ ...p, med_qty_cat: medQty, med_gp_cat: medGp, quadrant });
                });
            });

            // 5. Sinh kết quả phân tích thống nhất trên 8 nhóm quy tắc (chỉ sinh khi đủ dữ liệu!)
            const savedStates = JSON.parse(localStorage.getItem(STORAGE_KEYS.DSS_ACTIONS) || '{}');
            const findings = [];
            const addFinding = (f) => {
                findings.push({ ...f, status: savedStates[f.id] || 'PENDING' });
            };

            // Nhóm 1: Hiệu quả chi nhánh
            (rep.branches || []).forEach(b => {
                if (b.net_revenue > 0 && b.opex > 0) {
                    const opexRatio = Number(((b.opex / b.net_revenue) * 100).toFixed(1));
                    const opMargin = b.operating_margin_pct ?? 0;
                    if (opMargin < 15 || opexRatio > 55 || (b.profit_after_opex || 0) < 0) {
                        addFinding({
                            id: `DSS-BR-${b.branch_code}`,
                            ruleCode: 'RULE-BR-01',
                            group: 'BRANCH_EFFICIENCY',
                            groupLabel: 'Hiệu quả chi nhánh',
                            title: (b.profit_after_opex || 0) < 0
                                ? `Chi nhánh ${b.branch_code} đang có lợi nhuận sau chi phí vận hành âm`
                                : `Chi nhánh ${b.branch_code} có biên lợi nhuận sau chi phí vận hành thấp (${String(opMargin).replace('.', ',')}%)`,
                            targetObject: `${b.branch_code} — ${b.branch_name} (${b.market_name})`,
                            periodLabel: rep.periodLabel,
                            evidenceMetric: 'Lợi nhuận sau chi phí vận hành / Tỷ lệ chi phí',
                            evidenceValue: `Doanh thu thuần ${b.net_revenue.toLocaleString('vi-VN')} đ | Chi phí vận hành ${b.opex.toLocaleString('vi-VN')} đ (${String(opexRatio).replace('.', ',')}%) | Lợi nhuận sau chi phí ${(b.profit_after_opex || 0).toLocaleString('vi-VN')} đ`,
                            criteria: 'Biên lợi nhuận sau chi phí vận hành < 15% hoặc tỷ lệ chi phí trên doanh thu > 55%',
                            factorsToVerify: 'Chi phí mặt bằng cố định, số tháng hoạt động (khai trương ' + (b.opened_at || '—') + '), chi phí nhân sự theo ca.',
                            recommendation: 'Rà soát cơ cấu chi phí vận hành lớn (mặt bằng, nhân sự) tại phân hệ Chi phí & Lợi nhuận; đánh giá doanh thu theo giờ để tối ưu lịch ca.',
                            priority: (b.profit_after_opex || 0) < 0 ? 'HIGH' : 'MEDIUM',
                            targetView: 'costs',
                            nature: 'RULE_BASED_FINDING'
                        });
                    }
                }
                if (b.mom_growth_pct !== null && b.mom_growth_pct < -3) {
                    addFinding({
                        id: `DSS-BR-MOM-${b.branch_code}`,
                        ruleCode: 'RULE-BR-02',
                        group: 'BRANCH_EFFICIENCY',
                        groupLabel: 'Hiệu quả chi nhánh',
                        title: `Doanh thu ${b.branch_code} giảm ${String(Math.abs(b.mom_growth_pct)).replace('.', ',')}% so với kỳ trước`,
                        targetObject: `${b.branch_code} — ${b.branch_name}`,
                        periodLabel: rep.periodLabel,
                        evidenceMetric: 'Tăng trưởng so với tháng trước (%)',
                        evidenceValue: `Doanh thu thuần ${b.net_revenue.toLocaleString('vi-VN')} đ (${String(b.mom_growth_pct).replace('.', ',')}% so với tháng trước)`,
                        criteria: 'Tăng trưởng so với tháng trước < -3% (cần đối chiếu số ngày hoạt động giữa hai tháng)',
                        factorsToVerify: 'Chênh lệch số ngày trong tháng (ví dụ tháng 30 ngày so với tháng 31 ngày), biến động đơn tại cửa hàng và trực tuyến.',
                        recommendation: 'Kiểm tra doanh thu bình quân ngày trước khi kết luận suy giảm sức mua thực tế.',
                        priority: 'LOW',
                        targetView: 'reports',
                        nature: 'CALCULATED_FROM_DATA'
                    });
                }
            });

            // Nhóm 2: Danh mục sản phẩm (trong cùng danh mục)
            const starLowMargin = productMatrix.filter(p => p.quadrant === 'Bán nhiều, LN đơn vị thấp').slice(0, 2);
            starLowMargin.forEach(p => {
                addFinding({
                    id: `DSS-PD-LOW-${p.code}`,
                    ruleCode: 'RULE-PD-01',
                    group: 'PRODUCT_CATALOG',
                    groupLabel: 'Danh mục sản phẩm',
                    title: `${p.name} bán nhiều (${p.qty.toLocaleString('vi-VN')} món) nhưng lợi nhuận gộp đơn vị thấp hơn trung vị danh mục`,
                    targetObject: `${p.code} — ${p.name} (${p.category})`,
                    periodLabel: rep.periodLabel,
                    evidenceMetric: 'Số lượng bán & lợi nhuận đơn vị so với trung vị danh mục',
                    evidenceValue: `${p.qty.toLocaleString('vi-VN')} món | LN/đơn vị ${p.unit_gp.toLocaleString('vi-VN')} đ (Trung vị ${p.category}: ${p.med_gp_cat.toLocaleString('vi-VN')} đ) | Biên ${String(p.margin_pct).replace('.', ',')}%`,
                    criteria: 'Số lượng bán >= trung vị danh mục và lợi nhuận gộp đơn vị < trung vị cùng danh mục',
                    factorsToVerify: 'Định lượng nguyên vật liệu, giá vốn nguyên liệu nhập gần nhất, tỷ trọng quy cách bán ra.',
                    recommendation: 'Kiểm tra định lượng pha chế và cơ cấu giá bán theo quy cách, thị trường và kênh bán; không tự động ngừng bán.',
                    priority: 'MEDIUM',
                    targetView: 'pricing',
                    nature: 'RULE_BASED_FINDING'
                });
            });
            const hiddenGem = productMatrix.find(p => p.quadrant === 'Bán ít, LN đơn vị cao');
            if (hiddenGem) {
                addFinding({
                    id: `DSS-PD-GEM-${hiddenGem.code}`,
                    ruleCode: 'RULE-PD-02',
                    group: 'PRODUCT_CATALOG',
                    groupLabel: 'Danh mục sản phẩm',
                    title: `Cơ hội đẩy bán ${hiddenGem.name} (lợi nhuận đơn vị cao nhưng sản lượng còn thấp)`,
                    targetObject: `${hiddenGem.code} — ${hiddenGem.name} (${hiddenGem.category})`,
                    periodLabel: rep.periodLabel,
                    evidenceMetric: 'Số lượng bán & lợi nhuận gộp đơn vị',
                    evidenceValue: `${hiddenGem.qty.toLocaleString('vi-VN')} món (Trung vị: ${hiddenGem.med_qty_cat}) | LN/đơn vị ${hiddenGem.unit_gp.toLocaleString('vi-VN')} đ | Biên ${String(hiddenGem.margin_pct).replace('.', ',')}%`,
                    criteria: 'Số lượng bán < trung vị cùng danh mục và lợi nhuận gộp đơn vị >= trung vị',
                    factorsToVerify: 'Mức độ hiển thị trên thực đơn tại cửa hàng / trực tuyến và khả năng ghép combo.',
                    recommendation: 'Thử nghiệm đưa vào danh sách gợi ý hoặc ghép combo theo khung giờ tại phân hệ Combo.',
                    priority: 'LOW',
                    targetView: 'combos',
                    nature: 'RULE_BASED_FINDING'
                });
            }

            // Nhóm 3: Giá bán (kiểm tra pricing_master.json nếu có)
            let pricingLoaded = false;
            try {
                if (typeof this.ensurePricingLoaded === 'function') {
                    await this.ensurePricingLoaded();
                    const pBooks = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]');
                    if (Array.isArray(pBooks) && pBooks.length > 0) {
                        pricingLoaded = true;
                        const belowCost = pBooks.filter(r => Number(r.unit_cost || r.cogs || 0) > 0 && Number(r.sale_price || r.price || 0) < Number(r.unit_cost || r.cogs || 0));
                        if (belowCost.length > 0) {
                            const sample = belowCost[0];
                            addFinding({
                                id: 'DSS-PR-BELOWCOST',
                                ruleCode: 'RULE-PR-01',
                                group: 'PRICING',
                                groupLabel: 'Giá bán',
                                title: `Phát hiện ${belowCost.length} dòng giá có giá bán thấp hơn giá vốn tham chiếu`,
                                targetObject: `${sample.sku_code || sample.product_name} (${sample.market_code || 'Đa thị trường'})`,
                                periodLabel: 'Bảng giá hiện hành',
                                evidenceMetric: 'Giá bán so với giá vốn',
                                evidenceValue: `${Number(sample.sale_price || sample.price).toLocaleString('vi-VN')} đ < Giá vốn ${Number(sample.unit_cost || sample.cogs).toLocaleString('vi-VN')} đ`,
                                criteria: 'Giá bán < Giá vốn tham chiếu',
                                factorsToVerify: 'Giá vốn nguyên liệu cập nhật mới nhất và giá bán trên kênh tại cửa hàng / trực tuyến.',
                                recommendation: 'Rà soát ngay tại phân hệ Bảng giá.',
                                priority: 'HIGH',
                                targetView: 'pricing',
                                nature: 'CALCULATED_FROM_DATA'
                            });
                        } else {
                            addFinding({
                                id: 'DSS-PR-OK',
                                ruleCode: 'RULE-PR-01',
                                group: 'PRICING',
                                groupLabel: 'Giá bán',
                                title: 'Toàn bộ bảng giá đa thị trường (TP.HCM, Hà Nội, Đà Nẵng) đều cao hơn giá vốn tham chiếu',
                                targetObject: `${pBooks.length} dòng giá (Tại cửa hàng & Trực tuyến)`,
                                periodLabel: 'Bảng giá hiện hành',
                                evidenceMetric: 'Kiểm tra giá bán < giá vốn',
                                evidenceValue: '0 SKU bán dưới giá vốn',
                                criteria: 'So sánh giá bán niêm yết với giá vốn tham chiếu trên 3 thị trường × 2 kênh',
                                factorsToVerify: 'Theo dõi biến động giá nhập nguyên vật liệu tại phân hệ Nhà cung cấp.',
                                recommendation: 'Duy trì cấu trúc bảng giá hiện tại; không tự tăng giá khi chưa đánh giá phản hồi cầu.',
                                priority: 'LOW',
                                targetView: 'pricing',
                                nature: 'CALCULATED_FROM_DATA'
                            });
                        }
                    }
                }
            } catch (e) {}

            // Nhóm 4: Khuyến mãi
            const zeroVouchers = (bi.voucher_performance || []).filter(v => v.usage_count === 0);
            if (zeroVouchers.length > 0) {
                addFinding({
                    id: `DSS-PM-ZERO-${zeroVouchers[0].code}`,
                    ruleCode: 'RULE-PM-01',
                    group: 'PROMOTIONS',
                    groupLabel: 'Khuyến mãi',
                    title: `${zeroVouchers.length} mã voucher chưa ghi nhận lượt sử dụng (${zeroVouchers[0].code})`,
                    targetObject: `${zeroVouchers[0].code} — ${zeroVouchers[0].name}`,
                    periodLabel: 'Lũy kế hệ thống',
                    evidenceMetric: 'Lượt dùng hợp lệ',
                    evidenceValue: `0 lượt dùng (Mức giảm: ${zeroVouchers[0].discount_value}${zeroVouchers[0].discount_type === 'PERCENT' ? '%' : ' đ'})`,
                    criteria: 'Lượt sử dụng bằng 0 trên hệ thống',
                    factorsToVerify: 'Điều kiện giá trị đơn tối thiểu, phạm vi kênh áp dụng, đối tượng áp dụng hoặc thời hạn hiệu lực.',
                    recommendation: 'Kiểm tra cấu hình điều kiện áp dụng tại phân hệ Khuyến mãi; không tự thay đổi chính sách.',
                    priority: 'MEDIUM',
                    targetView: 'promotions',
                    nature: 'CALCULATED_FROM_DATA'
                });
            }

            // Nhóm 5: Khách hàng
            const segs = rep.customersSummary?.segments || [];
            const totalCustInScope = rep.customersSummary?.totalCustomers || 0;
            const dormantSeg = segs.find(s => String(s.segment || '').toLowerCase().includes('lâu chưa') || String(s.segment || '').toLowerCase().includes('ngủ') || String(s.segment || '').toLowerCase().includes('rủi'));
            if (dormantSeg && dormantSeg.count > 0) {
                addFinding({
                    id: 'DSS-CU-DORMANT',
                    ruleCode: 'RULE-CU-01',
                    group: 'CUSTOMERS',
                    groupLabel: 'Khách hàng',
                    title: `${dormantSeg.count} khách hàng thuộc nhóm "${dormantSeg.segment}" (${String(dormantSeg.share_pct).replace('.', ',')}%)`,
                    targetObject: `${totalCustInScope.toLocaleString('vi-VN')} khách hàng định danh trong phạm vi`,
                    periodLabel: 'Dữ liệu khách hàng hiện hành',
                    evidenceMetric: 'Số lượng & tỷ trọng nhóm hành vi',
                    evidenceValue: `${dormantSeg.count}/${totalCustInScope} khách (${String(dormantSeg.share_pct).replace('.', ',')}%) | Chi tiêu bình quân ${dormantSeg.avg_spent.toLocaleString('vi-VN')} đ`,
                    criteria: 'Phân nhóm hành vi khách hàng theo tần suất và thời gian mua gần nhất',
                    factorsToVerify: 'Lịch sử đơn hàng gần nhất và nhóm sản phẩm đã mua; không suy diễn ngoài dữ liệu mua hàng.',
                    recommendation: 'Lập kế hoạch chăm sóc lại dựa trên lịch sử giao dịch tại phân hệ Khách hàng; không tự gửi tin nhắn hay tạo voucher.',
                    priority: 'MEDIUM',
                    targetView: 'customers',
                    nature: 'RULE_BASED_FINDING'
                });
            }

            // Nhóm 6: Tồn kho & Nhà cung cấp
            const invBranch = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BRANCH) || '[]');
            const invBatches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');
            const lowStockItems = invBranch.filter(i => {
                const qty = Number(i.available_qty ?? i.on_hand_qty ?? i.stockQuantity ?? 0);
                const min = Number(i.min_stock_threshold ?? i.minThreshold ?? 10);
                return i.stock_status === 'LOW_STOCK' || i.stock_status === 'OUT_OF_STOCK' || qty <= min;
            });
            const expBatches = invBatches.filter(b => Number(b.days_until_expiry ?? 999) <= 15 && Number(b.quantity ?? 0) > 0);
            if (lowStockItems.length > 0 || expBatches.length > 0) {
                addFinding({
                    id: 'DSS-IV-ALERTS',
                    ruleCode: 'RULE-IV-01',
                    group: 'INVENTORY_SUPPLIERS',
                    groupLabel: 'Tồn kho & Nhà cung cấp',
                    title: `Cảnh báo kho: ${lowStockItems.length} nguyên vật liệu dưới định mức & ${expBatches.length} lô cận hạn (≤15 ngày)`,
                    targetObject: lowStockItems[0] ? `${lowStockItems[0].item_name} (${lowStockItems[0].branch_name || 'Kho chi nhánh'})` : 'Kho chuỗi 6 chi nhánh',
                    periodLabel: `Tồn kho tại ${this._formatSupDateVi ? this._formatSupDateVi(rep.anchorDate) : rep.anchorDate}`,
                    evidenceMetric: 'Tồn khả dụng so với định mức & hạn sử dụng',
                    evidenceValue: `${lowStockItems.length} mặt hàng dưới định mức | ${expBatches.length} lô ≤ 15 ngày`,
                    criteria: 'Tồn khả dụng <= định mức tối thiểu hoặc số ngày còn hạn <= 15 ngày',
                    factorsToVerify: 'Tốc độ tiêu thụ thực tế trung bình ngày và thời gian giao hàng của nhà cung cấp.',
                    recommendation: 'Ưu tiên xuất theo nguyên tắc hết hạn trước (FEFO) cho các lô cận hạn và kiểm tra kế hoạch nhập hàng tại phân hệ Quản lý kho; không tự tạo phiếu nhập.',
                    priority: 'HIGH',
                    targetView: 'inventory',
                    nature: 'CALCULATED_FROM_DATA'
                });
            }

            // Nhóm 7: Nhân sự & Ca làm việc
            if (peakHour && peakHour.orders_per_staff_hour > 0) {
                addFinding({
                    id: 'DSS-HR-PEAK',
                    ruleCode: 'RULE-HR-01',
                    group: 'WORKFORCE_SHIFTS',
                    groupLabel: 'Nhân sự & Ca làm việc',
                    title: `Khung giờ cao điểm ${peakHour.label} đạt ${peakHour.avg_orders} đơn/ngày (${peakHour.orders_per_staff_hour} đơn/giờ công)`,
                    targetObject: scope.branchCode && scope.branchCode !== 'all' ? scope.branchCode : 'Toàn chuỗi (6 chi nhánh)',
                    periodLabel: `${rep.periodLabel} (06:00–22:00)`,
                    evidenceMetric: 'Đơn trung bình/ngày & đơn/giờ công',
                    evidenceValue: `${peakHour.avg_orders} đơn/ngày | Doanh thu thuần TB ${peakHour.avg_revenue.toLocaleString('vi-VN')} đ/giờ | ${peakHour.orders_per_staff_hour} đơn/giờ công`,
                    criteria: 'Khung giờ có lưu lượng và mật độ đơn/giờ công cao nhất trong ngày',
                    factorsToVerify: 'Cơ cấu món pha chế trong khung giờ, tỷ lệ đơn giao hàng trực tuyến và lịch ca chi tiết.',
                    recommendation: 'Xem xét bố trí ca gối đầu qua khung giờ cao điểm tại phân hệ Nhân sự & Phân ca; không mặc định ít nhân viên là thiếu nhân sự.',
                    priority: 'MEDIUM',
                    targetView: 'employees',
                    nature: 'RULE_BASED_FINDING'
                });
            }

            // Nhóm 8: Mùa vụ & Thị trường
            const topEvent = [...eventsList].sort((a, b) => (b.avg_orders_day || 0) - (a.avg_orders_day || 0))[0];
            if (topEvent) {
                addFinding({
                    id: 'DSS-SE-EVENTS',
                    ruleCode: 'RULE-SE-01',
                    group: 'SEASONALITY_MARKETS',
                    groupLabel: 'Mùa vụ & Thị trường',
                    title: `Chuẩn bị nguồn lực cho giai đoạn cao điểm mùa vụ (Tham chiếu "${topEvent.event_name}": ${topEvent.avg_orders_day} đơn/ngày)`,
                    targetObject: topEvent.market_code === 'ALL' ? 'Toàn chuỗi (3 thị trường)' : topEvent.market_code,
                    periodLabel: 'Lịch sự kiện kinh doanh',
                    evidenceMetric: 'Đơn trung bình/ngày kỳ sự kiện',
                    evidenceValue: `${topEvent.avg_orders_day} đơn/ngày (Tổng doanh thu thuần sự kiện: ${topEvent.total_net_sales.toLocaleString('vi-VN')} đ)`,
                    criteria: 'Đối chiếu 13 sự kiện lịch kinh doanh và dữ liệu quan trắc thời tiết (không suy diễn nhân quả)',
                    factorsToVerify: 'Mức tồn kho nguyên vật liệu chủ lực, lịch nghỉ lễ của nhân sự ca và kế hoạch khuyến mãi.',
                    recommendation: 'Lập kế hoạch dự phòng nguyên vật liệu tại phân hệ Quản lý kho và rà soát công suất cung ứng tại phân hệ Nhà cung cấp.',
                    priority: 'HIGH',
                    targetView: 'suppliers',
                    nature: 'ASSUMPTION_TO_VERIFY'
                });
            }

            // Lọc theo filters UI (group, priority)
            const filteredFindings = findings.filter(f => {
                if (filters.group && filters.group !== 'ALL' && f.group !== filters.group) return false;
                if (filters.priority && filters.priority !== 'ALL' && f.priority !== filters.priority) return false;
                return true;
            });

            const groupCoverage = [
                { group: 'BRANCH_EFFICIENCY', label: 'Hiệu quả chi nhánh', status: 'FULL', note: 'Đủ dữ liệu doanh thu & chi phí vận hành 6 chi nhánh' },
                { group: 'PRODUCT_CATALOG', label: 'Danh mục sản phẩm', status: 'FULL', note: '72 SKU, 7 Combo, 16 Topping (Ma trận 2 chiều cùng danh mục)' },
                { group: 'PRICING', label: 'Giá bán', status: pricingLoaded ? 'FULL' : 'PARTIAL', note: pricingLoaded ? 'Đủ bảng giá 3 thị trường × 2 kênh' : 'Chưa nạp dữ liệu bảng giá' },
                { group: 'PROMOTIONS', label: 'Khuyến mãi', status: 'PARTIAL', note: 'Đủ dữ liệu Voucher; chưa có giao dịch Flash Sale tách riêng' },
                { group: 'CUSTOMERS', label: 'Khách hàng', status: 'FULL', note: `${totalCustInScope.toLocaleString('vi-VN')} khách hàng định danh trong phạm vi` },
                { group: 'INVENTORY_SUPPLIERS', label: 'Tồn kho & NCC', status: invBranch.length > 0 ? 'FULL' : 'PARTIAL', note: `${invBranch.length} dòng tồn kho, ${invBatches.length} lô hàng` },
                { group: 'WORKFORCE_SHIFTS', label: 'Nhân sự & Ca', status: 'FULL', note: 'Dữ liệu đơn hàng theo giờ & lịch phân ca' },
                { group: 'SEASONALITY_MARKETS', label: 'Mùa vụ & Thị trường', status: 'FULL', note: '13 sự kiện lịch kinh doanh' }
            ];

            return {
                rulesConfig: this.DSS_RULES_CONFIG,
                groupCoverage,
                findings: filteredFindings,
                allFindingsCount: findings.length,
                productMatrix,
                hourlySeries,
                peakHour,
                offPeakHour,
                branchPeaks,
                weatherList,
                eventsList,
                recommendations: filteredFindings // backward compatible alias
            };
        },

        simulateBusinessScenario: async function (params = {}) {
            this._assertServiceAccess('FINANCE_BI', 'view');
            const period = params.period || 'month';
            const branchCode = params.branchCode || 'all';
            const scope = { marketId: 'all', branchCode };
            const stats = await this.getDashboardStats(period, scope);
            const s = stats.summary;

            const revDeltaPct = Number(params.revDeltaPct || 0);
            const cogsDeltaPct = Number(params.cogsDeltaPct || 0);
            const opexDeltaPct = Number(params.opexDeltaPct || 0);
            const priceDeltaPct = Number(params.priceDeltaPct || 0);
            const qtyDeltaPct = Number(params.qtyDeltaPct || 0);

            const baseRevenue = s.totalRevenue || 0;
            const baseCogs = s.estimatedCOGS || 0;
            const baseGrossProfit = s.grossProfit || 0;
            const baseOpex = s.totalOpex || 0;
            const baseOperatingProfit = (s.profitAfterOpex !== null && s.profitAfterOpex !== undefined)
                ? s.profitAfterOpex
                : (baseGrossProfit - baseOpex);

            const revFactor = (1 + revDeltaPct / 100) * (1 + priceDeltaPct / 100) * (1 + qtyDeltaPct / 100);
            const qtyFactor = (1 + qtyDeltaPct / 100);

            const simRevenue = Math.round(baseRevenue * revFactor);
            const simCogs = Math.round(baseCogs * (1 + cogsDeltaPct / 100) * qtyFactor);
            const simGrossProfit = simRevenue - simCogs;
            const simOpex = Math.round(baseOpex * (1 + opexDeltaPct / 100));
            const simOperatingProfit = simGrossProfit - simOpex;

            return {
                isSimulated: true,
                disclaimer: 'KẾT QUẢ THEO KỊCH BẢN GIẢ ĐỊNH — KHÔNG PHẢI KẾT QUẢ KINH DOANH THỰC TẾ VÀ KHÔNG GHI VÀO HỆ THỐNG.',
                scopeLabel: branchCode === 'all' ? 'Toàn chuỗi (6 chi nhánh)' : `Chi nhánh ${branchCode}`,
                periodLabel: stats.periodLabel,
                inputs: { revDeltaPct, cogsDeltaPct, opexDeltaPct, priceDeltaPct, qtyDeltaPct },
                base: {
                    revenue: baseRevenue,
                    cogs: baseCogs,
                    grossProfit: baseGrossProfit,
                    opex: baseOpex,
                    operatingProfit: baseOperatingProfit,
                    grossMarginPct: baseRevenue > 0 ? Number(((baseGrossProfit / baseRevenue) * 100).toFixed(1)) : 0,
                    operatingMarginPct: baseRevenue > 0 ? Number(((baseOperatingProfit / baseRevenue) * 100).toFixed(1)) : 0
                },
                simulated: {
                    revenue: simRevenue,
                    cogs: simCogs,
                    grossProfit: simGrossProfit,
                    opex: simOpex,
                    operatingProfit: simOperatingProfit,
                    grossMarginPct: simRevenue > 0 ? Number(((simGrossProfit / simRevenue) * 100).toFixed(1)) : 0,
                    operatingMarginPct: simRevenue > 0 ? Number(((simOperatingProfit / simRevenue) * 100).toFixed(1)) : 0
                },
                delta: {
                    revenue: simRevenue - baseRevenue,
                    cogs: simCogs - baseCogs,
                    grossProfit: simGrossProfit - baseGrossProfit,
                    opex: simOpex - baseOpex,
                    operatingProfit: simOperatingProfit - baseOperatingProfit
                }
            };
        },

        calculateBreakEven: function (params = {}) {
            const revenue = Number(params.revenue || 0);
            const variableCosts = Number(params.variableCosts || 0);
            const fixedCosts = Number(params.fixedCosts || 0);

            if (revenue <= 0) {
                return { valid: false, reason: 'Doanh thu kỳ cơ sở phải lớn hơn 0 để tính điểm hòa vốn.' };
            }
            if (variableCosts < 0 || fixedCosts < 0) {
                return { valid: false, reason: 'Chi phí biến đổi và chi phí cố định không được âm.' };
            }
            const contributionMarginRatio = (revenue - variableCosts) / revenue;
            if (contributionMarginRatio <= 0) {
                return { valid: false, reason: 'Tỷ lệ lãi trên biến phí <= 0 (Doanh thu <= Chi phí biến đổi), không thể đạt điểm hòa vốn.' };
            }
            const breakEvenRevenue = Math.round(fixedCosts / contributionMarginRatio);
            const safetyMarginPct = Number((((revenue - breakEvenRevenue) / revenue) * 100).toFixed(1));
            return {
                valid: true,
                revenue,
                variableCosts,
                fixedCosts,
                contributionMarginRatioPct: Number((contributionMarginRatio * 100).toFixed(2)),
                breakEvenRevenue,
                safetyMarginPct,
                note: 'Tính theo phân loại chi phí cố định / biến đổi do người dùng xác nhận (không mặc định toàn bộ OPEX là định phí).'
            };
        },

        exportDssExcel: async function (dssData, filters = {}) {
            this._assertServiceAccess('FINANCE_BI', 'export');
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const now = new Date();
            const pad2 = n => String(n).padStart(2, '0');
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const exportedAtStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const metaLine = `Nhóm: ${filters.group || 'Tất cả'} | Ưu tiên: ${filters.priority || 'Tất cả'} | Kỳ: ${filters.period || 'month'} | Người xuất: ${exporterName} | Ngày xuất: ${exportedAtStr}`;

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = now;
            const sh = this._initReveExcelSheet(
                workbook,
                'Phân tích & Đề xuất',
                'BÁO CÁO PHÂN TÍCH & ĐỀ XUẤT QUYẾT ĐỊNH',
                metaLine,
                ['STT', 'Nhóm phân tích', 'Đối tượng', 'Kỳ thống kê', 'Chỉ số minh chứng', 'Giá trị minh chứng', 'Tiêu chí đánh giá', 'Vấn đề / Cơ hội', 'Đề xuất xử lý', 'Ưu tiên']
            );
            const priVi = { HIGH: 'Cao', MEDIUM: 'Trung bình', LOW: 'Thấp' };
            (dssData.findings || []).forEach((f, idx) => {
                const r = sh.addRow([
                    idx + 1,
                    f.groupLabel,
                    f.targetObject,
                    f.periodLabel,
                    f.evidenceMetric,
                    f.evidenceValue,
                    f.criteria,
                    f.title,
                    f.recommendation,
                    priVi[f.priority] || f.priority
                ]);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(10).alignment = { horizontal: 'center', vertical: 'middle' };
                }
            });
            this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 22, 3: 26, 4: 18, 5: 22, 6: 34, 7: 32, 8: 36, 9: 40, 10: 14 } });

            const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
            const fileName = `REVE_PhanTichDeXuat_${stamp}.xlsx`;
            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            return { success: true, fileName, rows: (dssData.findings || []).length };
        },

        exportScenarioExcel: async function (sim) {
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin — FE-05K Simulator';
            const sh = workbook.addWorksheet('Mô Phỏng Kịch Bản (Giả Định)');
            sh.addRow(['MÔ PHỎNG KỊCH BẢN KINH DOANH (KẾT QUẢ GIẢ ĐỊNH — KHÔNG PHẢI SỐ LIỆU THỰC TẾ)']).font = { size: 13, bold: true, color: { argb: 'FFC2410C' } };
            sh.addRow([`Phạm vi: ${sim.scopeLabel} | Kỳ cơ sở: ${sim.periodLabel}`]).font = { italic: true, size: 10 };
            sh.addRow([`Giả định: DTT ${sim.inputs.revDeltaPct}% | COGS ${sim.inputs.cogsDeltaPct}% | OPEX ${sim.inputs.opexDeltaPct}% | Giá bán ${sim.inputs.priceDeltaPct}% | Sản lượng ${sim.inputs.qtyDeltaPct}%`]).font = { size: 10 };
            sh.addRow([]);
            const hdr = sh.addRow(['Chỉ Tiêu', 'Kỳ Cơ Sở (Thực tế)', 'Kịch Bản Giả Định', 'Chênh Lệch']);
            hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } };
            [
                ['Doanh thu thuần', sim.base.revenue, sim.simulated.revenue, sim.delta.revenue],
                ['Giá vốn hàng bán (COGS)', sim.base.cogs, sim.simulated.cogs, sim.delta.cogs],
                ['Lợi nhuận gộp', sim.base.grossProfit, sim.simulated.grossProfit, sim.delta.grossProfit],
                ['Chi phí vận hành (OPEX)', sim.base.opex, sim.simulated.opex, sim.delta.opex],
                ['Lợi nhuận sau OPEX', sim.base.operatingProfit, sim.simulated.operatingProfit, sim.delta.operatingProfit]
            ].forEach(row => {
                const r = sh.addRow(row);
                [2, 3, 4].forEach(i => { r.getCell(i).numFmt = '#,##0'; });
            });
            sh.columns = [{ width: 28 }, { width: 22 }, { width: 22 }, { width: 22 }];
            const fileName = `reve_mo_phong_kich_ban_${new Date().toISOString().slice(0, 10)}.xlsx`;
            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            return { success: true, fileName };
        },

        updateDssRecommendationStatus: async function (recId, status) {
            await simulateNetworkDelay(60);
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.DSS_ACTIONS) || '{}');
            saved[recId] = status;
            localStorage.setItem(STORAGE_KEYS.DSS_ACTIONS, JSON.stringify(saved));
            this.logActivity({
                actionType: 'DSS_RECOMMENDATION_UPDATE',
                actionDesc: `Cập nhật trạng thái đề xuất quyết định ${recId} -> ${status}`,
                targetType: 'REPORT',
                targetId: recId,
                targetName: `Khuyến nghị ${recId}`,
                result: 'SUCCESS'
            });
            return { recId, status };
        },

        exportReportToCSV: function (reportType = 'orders', customOrders = null) {
            if (Array.isArray(reportType)) {
                customOrders = reportType;
                reportType = 'orders';
            }
            let csvContent = '\uFEFF'; // UTF-8 BOM cho Excel tiếng Việt

            if (reportType === 'orders' || reportType === 'sales') {
                const targetOrders = Array.isArray(customOrders)
                    ? customOrders
                    : JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');

                csvContent += 'Mã đơn hàng,Thời gian đặt,Tên người nhận,SĐT người nhận,Phương thức TT,Trạng thái TT,Tiền hàng (đ),Giảm giá (đ),Phí ship (đ),Tổng thanh toán (đ),Trạng thái đơn\n';
                targetOrders.forEach(o => {
                    const payMethod = normalizePaymentMethod(o.paymentMethod);
                    const payStatus = normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status);
                    const ordStatus = normalizeOrderStatus(o.status);
                    const line = [
                        `"${o.orderCode || ''}"`,
                        `"${new Date(o.createdAt).toLocaleString('vi-VN')}"`,
                        `"${(o.customerName || 'Khách vãng lai').replace(/"/g, '""')}"`,
                        `"${o.customerPhone || ''}"`,
                        `"${payMethod}"`,
                        `"${payStatus}"`,
                        o.subtotal || 0,
                        o.discountAmount || 0,
                        o.shippingFee || 0,
                        o.totalPayment || 0,
                        `"${ordStatus}"`
                    ].join(',');
                    csvContent += line + '\n';
                });

                if (typeof document !== 'undefined' && document && document.createElement && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL && URL.createObjectURL) {
                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.setAttribute('href', url);
                    link.setAttribute('download', 'reve-orders.csv');
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                }
                return { content: csvContent, fileName: 'reve-orders.csv' };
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

                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', `reve_inventory_${new Date().toISOString().slice(0, 10)}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                return;
            }
        },

        // Xuất danh sách đơn hàng sang file Excel .xlsx thực thụ (FE-05A.3 & FE-05A.4 - ExcelJS MIT)
        exportOrdersToExcel: async function (customOrders, filterInfo = {}) {
            this._assertServiceAccess('ORDERS', 'export');
            const enforcedScope = this._enforceScope({
                marketId: filterInfo.marketId || 'all',
                branchCode: filterInfo.branchCode || 'all'
            });

            let orders = Array.isArray(customOrders)
                ? customOrders.slice()
                : JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS) || '[]');

            const hasBranchData = orders.some(o => o && (o.branchCode || o.branchId || o.marketId));
            if (hasBranchData) {
                if (enforcedScope.marketId && enforcedScope.marketId !== 'all') {
                    orders = orders.filter(o => {
                        if (o.marketId) return o.marketId === enforcedScope.marketId;
                        if (o.branchCode) return String(o.branchCode).startsWith(enforcedScope.marketId + '-');
                        return true;
                    });
                }
                if (enforcedScope.branchCode && enforcedScope.branchCode !== 'all') {
                    orders = orders.filter(o => {
                        if (o.branchCode) return o.branchCode === enforcedScope.branchCode;
                        if (o.branchId) return String(o.branchId) === String(enforcedScope.branchCode);
                        return true;
                    });
                }
            }

            if (orders.length === 0) {
                throw new Error('Không có đơn hàng nào phù hợp với bộ lọc hiện tại để xuất Excel.');
            }

            const ExcelLib = (typeof ExcelJS !== 'undefined') ? ExcelJS : (typeof window !== 'undefined' ? window.ExcelJS : null);
            if (!ExcelLib) {
                throw new Error('Thư viện ExcelJS chưa sẵn sàng để tạo file .xlsx.');
            }

            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên cấp cao', username: 'admin', role: 'SUPER_ADMIN' };
            const adminFullName = String(currentAdmin.fullName || currentAdmin.username || 'Quản trị viên cấp cao')
                .replace(/Quản\s*Trị\s*Viên\s*\(Super\s*Admin\)/gi, 'Quản trị viên cấp cao')
                .replace(/Super\s*Admin/gi, 'Quản trị viên cấp cao');
            const adminUsername = currentAdmin.username || 'admin';
            const adminRoleVN = formatRoleName(currentAdmin.role || currentAdmin.roleName);

            const now = new Date();
            const exportTimeVN = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
                hour12: false
            }).format(now).replace(',', '');

            const scopeLabel = (enforcedScope.branchCode && enforcedScope.branchCode !== 'all')
                ? `Chi nhánh ${enforcedScope.branchCode}`
                : ((enforcedScope.marketId && enforcedScope.marketId !== 'all') ? `Thị trường ${enforcedScope.marketId}` : 'Toàn chuỗi');

            const workbook = new ExcelLib.Workbook();
            workbook.creator = 'Rêve Café & Tea';
            workbook.created = now;

            const headers = [
                'STT',
                'Mã đơn hàng',
                'Ngày đặt hàng',
                'Giờ đặt',
                'Tên người nhận',
                'Số điện thoại',
                'Phương thức thanh toán',
                'Trạng thái thanh toán',
                'Số món',
                'Tiền hàng (đ)',
                'Mã ưu đãi',
                'Giảm giá tiền hàng (đ)',
                'Giảm phí giao hàng (đ)',
                'Phí giao hàng (đ)',
                'Tổng thanh toán (đ)',
                'Trạng thái đơn hàng'
            ];

            const metaLine = `Phạm vi: ${scopeLabel} | Thời gian lọc: ${filterInfo.dateRange || 'Toàn thời gian'} | Trạng thái: ${filterInfo.status || 'Tất cả'} | Người xuất: ${adminFullName} (${adminRoleVN}) | Ngày xuất: ${exportTimeVN}`;
            const worksheet = this._initReveExcelSheet(workbook, 'Danh sách đơn hàng', 'BÁO CÁO DANH SÁCH ĐƠN HÀNG', metaLine, headers);

            const escapeFormula = (val) => {
                if (val === null || val === undefined) return '';
                let s = String(val).trim();
                if (!s || s === '-') return s || '-';
                if (/^[=+\-@]/.test(s)) {
                    s = "'" + s;
                }
                return s;
            };

            const pad2 = n => String(n).padStart(2, '0');
            let sumItems = 0;
            let sumSubtotal = 0;
            let sumDiscount = 0;
            let sumShipDiscount = 0;
            let sumShipFee = 0;
            let sumTotal = 0;

            orders.forEach((o, idx) => {
                const payMethod = normalizePaymentMethod(o.paymentMethod);
                const payStatus = normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status);
                const ordStatus = normalizeOrderStatus(o.status);

                let giamTienHang = 0;
                let giamPhiShip = 0;
                if (o.shippingDiscount !== undefined && o.shippingDiscount !== null) {
                    giamPhiShip = Number(o.shippingDiscount) || 0;
                    giamTienHang = Number(o.voucherDiscount !== undefined ? o.voucherDiscount : (o.discountAmount || 0));
                } else if (o.voucherCode === 'FREESHIP') {
                    giamPhiShip = Number(o.discountAmount || o.shippingFee || 0);
                    giamTienHang = 0;
                } else {
                    giamTienHang = Number(o.discountAmount || o.voucherDiscount || 0);
                    giamPhiShip = 0;
                }

                const dateObj = new Date(o.createdAt);
                const isDateValid = !isNaN(dateObj.getTime());
                const vnExcelDate = isDateValid ? convertDateToVNExcelDate(o.createdAt) : escapeFormula(o.createdAt);
                let timeStr = '-';
                if (isDateValid) {
                    const tParts = new Intl.DateTimeFormat('en-GB', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        hour: '2-digit', minute: '2-digit', hour12: false
                    }).formatToParts(dateObj);
                    timeStr = `${(tParts.find(p => p.type === 'hour') || {}).value || '00'}:${(tParts.find(p => p.type === 'minute') || {}).value || '00'}`;
                }

                const itemCount = Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0) : (Number(o.itemCount) || 0);
                const subtotalVal = Number(o.subtotal) || 0;
                const shipFeeVal = Number(o.shippingFee) || 0;
                const totalVal = Number(o.totalPayment) || 0;
                const cleanVoucher = (o.voucherCode && o.voucherCode !== '-') ? escapeFormula(o.voucherCode) : '-';

                sumItems += itemCount;
                sumSubtotal += subtotalVal;
                sumDiscount += giamTienHang;
                sumShipDiscount += giamPhiShip;
                sumShipFee += shipFeeVal;
                sumTotal += totalVal;

                const row = worksheet.addRow([
                    idx + 1,
                    escapeFormula(o.orderCode),
                    vnExcelDate,
                    timeStr,
                    escapeFormula(o.customerName || 'Khách vãng lai'),
                    escapeFormula(o.customerPhone || ''),
                    escapeFormula(payMethod),
                    escapeFormula(payStatus),
                    itemCount,
                    subtotalVal,
                    cleanVoucher,
                    giamTienHang,
                    giamPhiShip,
                    shipFeeVal,
                    totalVal,
                    escapeFormula(ordStatus)
                ]);

                row.height = 22;
                if (typeof row.getCell === 'function') {
                    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(2).numFmt = '@';
                    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };
                    if (isDateValid) {
                        row.getCell(3).numFmt = 'dd/mm/yyyy';
                    }
                    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                    row.getCell(6).numFmt = '@';
                    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'left' };
                    row.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(9).numFmt = '#,##0';
                    row.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(11).alignment = { vertical: 'middle', horizontal: 'center' };
                    row.getCell(16).alignment = { vertical: 'middle', horizontal: 'center' };

                    [10, 12, 13, 14, 15].forEach(cIdx => {
                        const cell = row.getCell(cIdx);
                        cell.numFmt = '#,##0 "đ"';
                        cell.alignment = { vertical: 'middle', horizontal: 'right' };
                    });

                    row.eachCell((cell) => {
                        cell.font = { name: 'Calibri', size: 10.5, color: { argb: 'FF2C1810' } };
                        cell.border = {
                            top: { style: 'thin', color: { argb: 'FFF0EAE3' } },
                            bottom: { style: 'thin', color: { argb: 'FFF0EAE3' } },
                            left: { style: 'thin', color: { argb: 'FFF0EAE3' } },
                            right: { style: 'thin', color: { argb: 'FFF0EAE3' } }
                        };
                    });
                }
            });

            const totalRow = worksheet.addRow([
                '',
                'Tổng cộng',
                `${orders.length} đơn`,
                '', '', '', '', '',
                sumItems,
                sumSubtotal,
                '',
                sumDiscount,
                sumShipDiscount,
                sumShipFee,
                sumTotal,
                ''
            ]);
            if (totalRow && typeof totalRow.getCell === 'function') {
                totalRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'left' };
                totalRow.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
                totalRow.getCell(9).numFmt = '#,##0';
                totalRow.getCell(9).alignment = { vertical: 'middle', horizontal: 'right' };
                [10, 12, 13, 14, 15].forEach(cIdx => {
                    const cell = totalRow.getCell(cIdx);
                    cell.numFmt = '#,##0 "đ"';
                    cell.alignment = { vertical: 'middle', horizontal: 'right' };
                });
            }

            this._finalizeReveExcelSheet(worksheet, {
                hasTotalRow: true,
                minWidths: { 1: 6, 2: 20, 3: 14, 4: 10, 5: 22, 6: 15, 7: 22, 8: 22, 9: 10, 10: 16, 11: 14, 12: 18, 13: 18, 14: 16, 15: 18, 16: 18 }
            });

            // ========================================================
            // SHEET 2: THÔNG TIN XUẤT DỮ LIỆU
            // ========================================================
            const metaSheet = workbook.addWorksheet('Thông tin xuất dữ liệu');
            metaSheet.columns = [
                { header: 'Thông tin / Tiêu chí', key: 'key', width: 30 },
                { header: 'Giá trị áp dụng', key: 'value', width: 48 }
            ];

            metaSheet.mergeCells('A1:B1');
            const titleCell = metaSheet.getCell('A1');
            titleCell.value = 'THÔNG TIN BÁO CÁO ĐƠN HÀNG';
            titleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
            titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
            metaSheet.getRow(1).height = 30;

            const metaHeader = metaSheet.getRow(2);
            metaHeader.height = 24;
            metaHeader.getCell(1).value = 'Thông tin / Tiêu chí';
            metaHeader.getCell(2).value = 'Giá trị áp dụng';
            [metaHeader.getCell(1), metaHeader.getCell(2)].forEach(c => {
                c.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF2B1D19' } };
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3ECE3' } };
                c.alignment = { vertical: 'middle', horizontal: 'left' };
                c.border = {
                    top: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                    bottom: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                    left: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                    right: { style: 'thin', color: { argb: 'FFE8DDCF' } }
                };
            });

            const metaEntries = [
                { key: 'Tên báo cáo', value: 'Báo cáo danh sách đơn hàng Rêve Café & Tea' },
                { key: 'Phạm vi dữ liệu', value: scopeLabel },
                { key: 'Họ tên người thực hiện', value: adminFullName },
                { key: 'Tên tài khoản', value: adminUsername },
                { key: 'Vai trò', value: adminRoleVN },
                { key: 'Thời điểm xuất', value: exportTimeVN },
                { key: 'Múi giờ áp dụng', value: 'Asia/Ho_Chi_Minh (UTC+7)' },
                { key: 'Tổng số bản ghi được xuất', value: `${orders.length} đơn hàng` },
                { key: 'Khoảng thời gian lọc', value: filterInfo.dateRange || 'Toàn thời gian' },
                { key: 'Trạng thái đơn hàng', value: filterInfo.status || 'Tất cả' },
                { key: 'Phương thức thanh toán', value: filterInfo.paymentMethod || 'Tất cả' },
                { key: 'Trạng thái thanh toán', value: filterInfo.paymentStatus || 'Tất cả' },
                { key: 'Từ khóa tìm kiếm', value: filterInfo.search ? `"${filterInfo.search}"` : '(Không có)' }
            ];

            metaEntries.forEach((entry, idx) => {
                const r = metaSheet.addRow({ key: entry.key, value: entry.value });
                r.height = 22;
                const cKey = r.getCell(1);
                const cVal = r.getCell(2);
                cKey.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2B1D19' } };
                cKey.alignment = { vertical: 'middle', horizontal: 'left' };
                cVal.font = { name: 'Calibri', size: 10, color: { argb: 'FF2B1D19' } };
                cVal.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
                const bgArgb = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFAF7F2';
                cKey.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
                cVal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
                [cKey, cVal].forEach(c => {
                    c.border = {
                        top: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        bottom: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        left: { style: 'thin', color: { argb: 'FFE8DDCF' } },
                        right: { style: 'thin', color: { argb: 'FFE8DDCF' } }
                    };
                });
            });

            metaSheet.views = [{ showGridLines: true }];

            const vnDateObj = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
            const fileName = `REVE_DonHang_${vnDateObj.getFullYear()}${pad2(vnDateObj.getMonth() + 1)}${pad2(vnDateObj.getDate())}_${pad2(vnDateObj.getHours())}${pad2(vnDateObj.getMinutes())}.xlsx`;

            const buffer = await workbook.xlsx.writeBuffer();
            if (typeof document !== 'undefined' && document && document.createElement && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', fileName);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            this.logActivity({
                actionType: 'TRIGGER_EXPORT_EXCEL',
                actionDesc: `Xuất file Excel "${fileName}" (${orders.length} đơn)`,
                targetType: 'REPORT',
                result: 'TRIGGERED_DOWNLOAD',
                metadata: { fileName, recordCount: orders.length, filterInfo }
            });

            return { buffer, fileName };
        },

        // 9. CÀI ĐẶT CỬA HÀNG & NHÂN VIÊN
        // ========================================================
        

        // ========================================================
        

        // ========================================================
        // ========================================================
        // 9. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC (FE-05M)
        // ========================================================
        _normalizeSupText: function (val) {
            return String(val || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toLowerCase()
                .trim();
        },

        _getSupAccessCtx: async function () {
            if (typeof window === 'undefined' || !window.ReveAdminAccess) return null;
            const currentAdmin = typeof this.getCurrentAdmin === 'function' ? this.getCurrentAdmin() : null;
            if (!currentAdmin) return null;
            if (typeof window.ReveAdminAccess.loadContext === 'function' && typeof sessionStorage !== 'undefined') {
                try {
                    const loaded = await window.ReveAdminAccess.loadContext(this, sessionStorage);
                    if (loaded && loaded.active) return loaded;
                } catch {}
            }
            if (typeof window.ReveAdminAccess.contextFor === 'function') {
                const fallbackAcc = currentAdmin.status ? currentAdmin : { ...currentAdmin, status: 'ACTIVE' };
                let matrix = {};
                try {
                    if (typeof this.getAdminRolesAndMatrix === 'function') {
                        const rm = await this.getAdminRolesAndMatrix();
                        matrix = rm?.matrix || {};
                    }
                } catch {}
                return window.ReveAdminAccess.contextFor(fallbackAcc, matrix);
            }
            return null;
        },

        _canReadSupFinance: async function () {
            const ctx = await this._getSupAccessCtx();
            if (ctx) {
                return ctx?.active?.role === 'SUPER_ADMIN' || Boolean(ctx?.permissions?.includes('FINANCE_SENSITIVE_READ'));
            }
            const currentAdmin = typeof this.getCurrentAdmin === 'function' ? this.getCurrentAdmin() : null;
            if (!currentAdmin) return true;
            return currentAdmin.role === 'SUPER_ADMIN' || (Array.isArray(currentAdmin.permissions) && currentAdmin.permissions.includes('FINANCE_SENSITIVE_READ'));
        },

        _requireSupAccess: async function (action) {
            const ctx = await this._getSupAccessCtx();
            if (!ctx) return true;
            if (!window.ReveAdminAccess.can(ctx, 'SUPPLIERS', action)) {
                throw new Error(`403 Forbidden: Tài khoản không có quyền "${action}" trên phân hệ Nhà cung cấp.`);
            }
            return true;
        },

        _matchSupplierPo: function (order, supplier) {
            if (!order || !supplier) return false;
            if (order.supplier_id != null && order.supplier_id !== '') {
                return Number(order.supplier_id) === Number(supplier.id);
            }
            if (order.supplier_code && supplier.code) {
                return String(order.supplier_code).toLowerCase() === String(supplier.code).toLowerCase();
            }
            if (order.supplier_name && supplier.name) {
                return this._normalizeSupText(order.supplier_name) === this._normalizeSupText(supplier.name);
            }
            return false;
        },

        _isReceivedPo: function (order) {
            const st = String(order?.status || '').toUpperCase();
            return st === 'RECEIVED' || st === 'COMPLETED';
        },

        _getPoDateObj: function (order) {
            const raw = order?.received_at || order?.ordered_at;
            if (!raw) return null;
            const d = new Date(String(raw).includes('T') ? raw : String(raw).replace(' ', 'T'));
            return Number.isNaN(d.getTime()) ? null : d;
        },

        _formatSupDateVi: function (raw) {
            if (!raw) return '';
            const d = new Date(String(raw).includes('T') ? raw : String(raw).replace(' ', 'T'));
            if (Number.isNaN(d.getTime())) return String(raw);
            const pad2 = n => String(n).padStart(2, '0');
            return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
        },

        _getLatestPoMeta: function (orders) {
            const receivedDates = (orders || [])
                .filter(o => this._isReceivedPo(o))
                .map(o => this._getPoDateObj(o))
                .filter(Boolean)
                .sort((a, b) => b - a);
            if (receivedDates.length === 0) {
                return { latestDataMonth: '2026-11', dataCutoffDate: 'Chưa có dữ liệu' };
            }
            const latest = receivedDates[0];
            const pad2 = n => String(n).padStart(2, '0');
            return {
                latestDataMonth: `${latest.getFullYear()}-${pad2(latest.getMonth() + 1)}`,
                dataCutoffDate: `${pad2(latest.getDate())}/${pad2(latest.getMonth() + 1)}/${latest.getFullYear()}`
            };
        },

        _filterOrdersByPeriod: function (orders, filters = {}, latestDataMonth = '2026-11') {
            const mode = filters.periodMode || 'all_time';
            if (mode === 'all_time') return orders;
            return (orders || []).filter(o => {
                const d = this._getPoDateObj(o);
                if (!d) return false;
                const y = d.getFullYear();
                const m = d.getMonth() + 1;
                if (mode === 'month') {
                    const target = filters.month || latestDataMonth;
                    const [ty, tm] = target.split('-').map(Number);
                    return y === ty && m === tm;
                }
                if (mode === 'quarter') {
                    const target = filters.quarter || `${latestDataMonth.slice(0, 4)}-Q${Math.ceil(Number(latestDataMonth.slice(5, 7)) / 3)}`;
                    const [tyStr, qStr] = target.split('-Q');
                    const ty = Number(tyStr);
                    const tq = Number(qStr);
                    const q = Math.ceil(m / 3);
                    return y === ty && q === tq;
                }
                if (mode === 'year') {
                    const ty = Number(filters.year || latestDataMonth.slice(0, 4));
                    return y === ty;
                }
                if (mode === 'custom') {
                    const from = filters.fromDate ? new Date(filters.fromDate + 'T00:00:00') : null;
                    const to = filters.toDate ? new Date(filters.toDate + 'T23:59:59') : null;
                    if (from && d < from) return false;
                    if (to && d > to) return false;
                    return true;
                }
                return true;
            });
        },

        ensureSuppliersLoaded: async function () {
            await ensureSyncedDataCacheVersion();
            const existing = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
            if (!existing || existing === '[]') {
                try {
                    const res = await fetch('/admin/data/suppliers_master.json?v=' + Date.now());
                    if (res.ok) {
                        const data = await res.json();
                        localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(data));
                        return data;
                    }
                } catch (e) {
                    console.warn('[FE-05M] Could not fetch /admin/data/suppliers_master.json:', e);
                }
            }
            return JSON.parse(existing || '[]');
        },

        getSuppliers: async function (filters = {}) {
            await this._requireSupAccess('view');
            await simulateNetworkDelay(100);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const canFinance = await this._canReadSupFinance();
            const rawSuppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const allOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');
            const receivedOrders = allOrders.filter(o => this._isReceivedPo(o));
            const { latestDataMonth, dataCutoffDate } = this._getLatestPoMeta(receivedOrders);
            const periodReceivedOrders = this._filterOrdersByPeriod(receivedOrders, filters, latestDataMonth);

            // Tính toán số đơn PO đã nhận, tổng giá trị nhập trong kỳ và lần nhập gần nhất
            let suppliers = rawSuppliers.map(s => {
                const copy = { ...s };
                const sAllReceived = receivedOrders.filter(o => this._matchSupplierPo(o, copy));
                const sPeriodReceived = periodReceivedOrders.filter(o => this._matchSupplierPo(o, copy));

                copy.total_pos = sPeriodReceived.length;
                copy.total_all_pos = allOrders.filter(o => this._matchSupplierPo(o, copy)).length;
                copy.total_spend = sPeriodReceived.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

                if (sAllReceived.length > 0) {
                    const sorted = [...sAllReceived].sort((a, b) => (this._getPoDateObj(b)?.getTime() || 0) - (this._getPoDateObj(a)?.getTime() || 0));
                    copy.last_po_date = this._formatSupDateVi(sorted[0].received_at || sorted[0].ordered_at);
                    copy.last_po_code = sorted[0].po_code;
                } else {
                    copy.last_po_date = null;
                    copy.last_po_code = null;
                }

                if (!canFinance) {
                    copy.credit_limit_redacted = true;
                    copy.credit_limit = null;
                    copy.total_spend = null;
                }
                return copy;
            });

            // 4 KPI chuẩn: phân tách KPI hồ sơ tĩnh và KPI giao dịch theo kỳ
            const totalSuppliers = suppliers.length;
            const activeSuppliers = suppliers.filter(s => s.is_active !== false).length;
            const activePeriodSuppliers = suppliers.filter(s => s.total_pos > 0).length;
            const totalSpend = canFinance
                ? periodReceivedOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0)
                : null;
            const receivedPoCount = periodReceivedOrders.length;

            // 1. Lọc theo danh mục vật tư
            if (filters.category && filters.category !== 'all') {
                const catNorm = this._normalizeSupText(filters.category);
                suppliers = suppliers.filter(s => this._normalizeSupText(s.category).includes(catNorm));
            }

            // 2. Lọc theo trạng thái
            if (filters.status && filters.status !== 'all') {
                const isActive = filters.status === 'active';
                suppliers = suppliers.filter(s => (s.is_active !== false) === isActive);
            }

            // 3. Tìm kiếm tiếng Việt có dấu / không dấu (Mã NCC, Tên, MST, Người liên hệ, SĐT, Email)
            if (filters.search && filters.search.trim()) {
                const qNorm = this._normalizeSupText(filters.search);
                const qRaw = String(filters.search).toLowerCase().trim();
                suppliers = suppliers.filter(s =>
                    this._normalizeSupText(s.code).includes(qNorm) ||
                    this._normalizeSupText(s.name).includes(qNorm) ||
                    this._normalizeSupText(s.short_name).includes(qNorm) ||
                    this._normalizeSupText(s.tax_id).includes(qNorm) ||
                    this._normalizeSupText(s.contact_name).includes(qNorm) ||
                    String(s.phone || '').includes(qRaw) ||
                    this._normalizeSupText(s.email).includes(qNorm)
                );
            }

            const total = suppliers.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const safePage = Math.min(Math.max(1, page), totalPages);
            const start = (safePage - 1) * pageSize;
            const paginated = suppliers.slice(start, start + pageSize);

            return {
                data: paginated,
                filteredAll: suppliers,
                total,
                page: safePage,
                pageSize,
                totalPages,
                totalSuppliers,
                activeSuppliers,
                activePeriodSuppliers,
                totalSpend,
                receivedPoCount,
                latestDataMonth,
                dataCutoffDate,
                canReadFinance: canFinance
            };
        },

        getSupplierDetail: async function (id, poFilterPeriod = 'ALL') {
            await this._requireSupAccess('view');
            await simulateNetworkDelay(80);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const canFinance = await this._canReadSupFinance();
            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');
            const batches = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY_BATCHES) || '[]');

            const rawSupplier = suppliers.find(s => Number(s.id) === Number(id) || s.code === String(id));
            if (!rawSupplier) throw new Error('Không tìm thấy nhà cung cấp.');

            const supplier = { ...rawSupplier };
            const allMatchedPos = orders
                .filter(o => this._matchSupplierPo(o, supplier))
                .sort((a, b) => (this._getPoDateObj(b)?.getTime() || 0) - (this._getPoDateObj(a)?.getTime() || 0));

            const { latestDataMonth } = this._getLatestPoMeta(allMatchedPos.filter(o => this._isReceivedPo(o)));

            // Lọc PO theo kỳ nếu có
            let pos = allMatchedPos;
            if (poFilterPeriod === '30d') {
                pos = this._filterOrdersByPeriod(allMatchedPos, { periodMode: 'month', month: latestDataMonth }, latestDataMonth);
            } else if (poFilterPeriod === 'quarter') {
                pos = this._filterOrdersByPeriod(allMatchedPos, { periodMode: 'quarter' }, latestDataMonth);
            } else if (poFilterPeriod === 'year') {
                pos = this._filterOrdersByPeriod(allMatchedPos, { periodMode: 'year', year: '2026' }, latestDataMonth);
            }

            const receivedAllPos = allMatchedPos.filter(o => this._isReceivedPo(o));
            const receivedPos = pos.filter(o => this._isReceivedPo(o));
            const totalSpend = receivedPos.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
            const avgOrderValue = receivedPos.length > 0 ? Math.round(totalSpend / receivedPos.length) : 0;

            // Tab 2: Hàng hóa & Giá nhập từ danh mục NCC + lô nhập thực tế của NCC (không lấy COGS hệ thống chung)
            const rawItems = Array.isArray(supplier.items_supplied) ? supplier.items_supplied : [];
            const items = rawItems.map(item => {
                const sku = item.material_code || item.sku || '';
                const conv = Number(item.conversion_factor) || 1;
                const itemBatches = batches.filter(b =>
                    (b.item_code || b.sku) === sku &&
                    (!b.supplier_id || Number(b.supplier_id) === Number(supplier.id))
                );

                // Tính giá nhập gần nhất & giá BQ gia quyền trên đơn vị cơ sở từ các lô nhập thực tế
                let weightedAvgBase = null;
                let latestBatchPriceBase = null;
                if (itemBatches.length > 0) {
                    let sumQty = 0;
                    let sumCost = 0;
                    const sortedB = [...itemBatches].sort((a, b) => new Date(b.received_at || 0) - new Date(a.received_at || 0));
                    const latestUnitCost = Number(sortedB[0].import_unit_cost);
                    if (Number.isFinite(latestUnitCost) && latestUnitCost > 0) {
                        latestBatchPriceBase = latestUnitCost;
                    }
                    itemBatches.forEach(b => {
                        const q = Number(b.initial_qty || b.qty || 0);
                        const c = Number(b.import_unit_cost || 0);
                        if (q > 0 && c > 0) {
                            sumQty += q;
                            sumCost += q * c;
                        }
                    });
                    if (sumQty > 0) {
                        weightedAvgBase = Math.round(sumCost / sumQty);
                    }
                }

                const eqPrice = item.equivalent_price_per_base != null
                    ? Number(item.equivalent_price_per_base)
                    : (Number(item.current_price || item.contract_price || 0) / conv);
                const lastPrice = latestBatchPriceBase != null
                    ? latestBatchPriceBase
                    : (item.last_purchase_price != null ? Number(item.last_purchase_price) : eqPrice);

                const mapped = {
                    ...item,
                    equivalent_price_per_base: eqPrice,
                    last_purchase_price: lastPrice,
                    weighted_avg_price: weightedAvgBase != null ? weightedAvgBase : lastPrice
                };
                if (!canFinance) {
                    mapped.finance_redacted = true;
                    mapped.current_price = null;
                    mapped.contract_price = null;
                    mapped.equivalent_price_per_base = null;
                    mapped.last_purchase_price = null;
                    mapped.weighted_avg_price = null;
                }
                return mapped;
            });

            // Biến động giá thực tế từ price_history (không hardcode <= 5%)
            const priceChanges = [];
            rawItems.forEach(it => {
                const ph = Array.isArray(it.price_history) ? it.price_history : [];
                if (ph.length >= 2) {
                    const prev = Number(ph[ph.length - 2].unit_price || 0);
                    const curr = Number(ph[ph.length - 1].unit_price || 0);
                    if (prev > 0) {
                        const pct = ((curr - prev) / prev) * 100;
                        priceChanges.push({
                            code: it.material_code,
                            name: it.material_name,
                            prevPrice: prev,
                            currPrice: curr,
                            pctChange: Number(pct.toFixed(1)),
                            effectiveDate: ph[ph.length - 1].effective_date
                        });
                    }
                }
            });

            // Chỉ tính OTIF / tỷ lệ lỗi khi PO thực tế có trường expected_delivery_at / defect_qty
            const posWithExpected = receivedAllPos.filter(o => Boolean(o.expected_delivery_at || o.promised_date));
            let otifRate = null;
            if (posWithExpected.length > 0) {
                const onTimeCount = posWithExpected.filter(o => {
                    const exp = new Date(o.expected_delivery_at || o.promised_date);
                    const rec = this._getPoDateObj(o);
                    return rec && !Number.isNaN(exp.getTime()) && rec <= exp;
                }).length;
                otifRate = Number(((onTimeCount / posWithExpected.length) * 100).toFixed(1));
            }

            const posWithQc = receivedAllPos.filter(o => o.defect_qty != null || o.returned_qty != null);
            let defectRate = null;
            if (posWithQc.length > 0) {
                const totalItemsQty = posWithQc.reduce((s, o) => s + Number(o.total_items || 1), 0);
                const totalDefect = posWithQc.reduce((s, o) => s + Number(o.defect_qty || o.returned_qty || 0), 0);
                defectRate = totalItemsQty > 0 ? Number(((totalDefect / totalItemsQty) * 100).toFixed(1)) : 0;
            }

            if (!canFinance) {
                supplier.credit_limit = null;
                supplier.credit_limit_redacted = true;
            }

            const topItem = items.length > 0 ? items[0].material_name : 'Chưa có mặt hàng niêm yết';

            return {
                supplier,
                hasTransactions: allMatchedPos.length > 0,
                canReadFinance: canFinance,
                items,
                pos: canFinance ? pos : pos.map(o => ({ ...o, total_amount: null, finance_redacted: true })),
                performance: {
                    totalOrders: pos.length,
                    receivedOrders: receivedPos.length,
                    totalPos: receivedPos.length,
                    totalSpend: canFinance ? totalSpend : null,
                    avgOrderValue: canFinance ? avgOrderValue : null,
                    topItem,
                    otifRate,
                    defectRate,
                    priceChanges: canFinance ? priceChanges : []
                }
            };
        },

        toggleSupplierStatus: async function (id, meta = {}) {
            await this._requireSupAccess('edit');
            await simulateNetworkDelay(100);
            await this.ensureSuppliersLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const idx = suppliers.findIndex(s => Number(s.id) === Number(id) || s.code === String(id));
            if (idx === -1) throw new Error('Không tìm thấy nhà cung cấp.');

            const currentAdmin = JSON.parse(localStorage.getItem('reve_admin_user') || 'null');
            const actor = currentAdmin?.fullName || currentAdmin?.username || 'Admin';
            const nextActive = !(suppliers[idx].is_active !== false);
            const reason = String(meta.reason || '').trim();
            if (!nextActive && !reason) {
                throw new Error('Vui lòng nhập lý do khi ngừng hợp tác với nhà cung cấp.');
            }

            suppliers[idx].is_active = nextActive;
            suppliers[idx].updated_at = new Date().toISOString();
            suppliers[idx].status_history = Array.isArray(suppliers[idx].status_history) ? suppliers[idx].status_history : [];
            suppliers[idx].status_history.push({
                status: nextActive ? 'ACTIVE' : 'INACTIVE',
                reason: reason || (nextActive ? 'Khôi phục hợp tác' : 'Ngừng hợp tác'),
                actor,
                at: suppliers[idx].updated_at
            });

            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
            return suppliers[idx];
        },

        deleteSupplier: async function (id) {
            await this._requireSupAccess('delete');
            await simulateNetworkDelay(120);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            const supplier = suppliers.find(s => Number(s.id) === Number(id) || s.code === String(id));
            if (!supplier) throw new Error('Không tìm thấy nhà cung cấp.');

            // Chặn xóa vật lý nếu đã phát sinh giao dịch nhập hàng (PO)
            const hasOrders = orders.some(o => this._matchSupplierPo(o, supplier));
            if (hasOrders) {
                throw new Error('Nhà cung cấp này đã phát sinh giao dịch nhập hàng. Để bảo toàn lịch sử giao dịch, hệ thống không cho phép xóa hồ sơ. Bạn có thể chuyển sang trạng thái Ngừng hợp tác.');
            }

            const filtered = suppliers.filter(s => Number(s.id) !== Number(supplier.id));
            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(filtered));
            return { success: true, deletedCode: supplier.code };
        },

        saveSupplier: async function (payload) {
            await this._requireSupAccess(payload.id ? 'edit' : 'create');
            await simulateNetworkDelay(120);
            await this.ensureSuppliersLoaded();
            await this.ensureInventoryLoaded();

            const suppliers = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUPPLIERS) || '[]');
            const orders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');

            const code = String(payload.code || '').trim().toUpperCase();
            const name = String(payload.name || '').trim();
            const taxId = String(payload.taxId || '').trim();
            const category = String(payload.category || '').trim();
            const contactName = String(payload.contactName || '').trim();
            const phone = String(payload.phone || '').trim();
            const email = String(payload.email || '').trim();
            const address = String(payload.address || '').trim();
            const paymentTerms = String(payload.paymentTerms || '').trim();
            const certs = String(payload.certs || '').trim();
            const note = String(payload.note || '').trim();

            if (!code) throw new Error('Vui lòng nhập mã nhà cung cấp.');
            if (!name) throw new Error('Vui lòng nhập tên doanh nghiệp / công ty.');
            if (!category) throw new Error('Vui lòng chọn nhóm vật tư cung cấp.');
            if (!contactName) throw new Error('Vui lòng nhập người đại diện liên hệ.');
            if (!/^0\d{8,10}$/.test(phone.replace(/[\s.-]/g, ''))) {
                throw new Error('Số điện thoại không hợp lệ (bắt đầu bằng 0 và gồm 9–11 chữ số).');
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error('Email đặt hàng không đúng định dạng.');
            }
            if (!address) throw new Error('Vui lòng nhập địa chỉ trụ sở / kho hàng.');

            let creditLimit = null;
            if (payload.creditLimit !== null && payload.creditLimit !== undefined && String(payload.creditLimit).trim() !== '') {
                const parsedLimit = Number(payload.creditLimit);
                if (!Number.isFinite(parsedLimit) || parsedLimit < 0) {
                    throw new Error('Hạn mức công nợ không được âm.');
                }
                creditLimit = parsedLimit;
            }

            let savedSupplier = null;

            if (payload.id) {
                const idx = suppliers.findIndex(s => Number(s.id) === Number(payload.id));
                if (idx === -1) throw new Error('Không tìm thấy nhà cung cấp để cập nhật.');

                const existing = suppliers[idx];
                const hasOrders = orders.some(o => this._matchSupplierPo(o, existing));
                if (hasOrders && code !== String(existing.code || '').toUpperCase()) {
                    throw new Error('Không thể thay đổi Mã nhà cung cấp khi đã phát sinh giao dịch nhập hàng.');
                }

                if (suppliers.some(s => Number(s.id) !== Number(payload.id) && String(s.code || '').toUpperCase() === code)) {
                    throw new Error(`Mã nhà cung cấp "${code}" đã tồn tại trên hệ thống.`);
                }
                if (taxId && suppliers.some(s => Number(s.id) !== Number(payload.id) && String(s.tax_id || '').trim() === taxId)) {
                    throw new Error(`Mã số thuế "${taxId}" đã thuộc về một nhà cung cấp khác.`);
                }

                suppliers[idx] = {
                    ...existing,
                    code: hasOrders ? existing.code : code,
                    name,
                    tax_id: taxId,
                    category,
                    contact_name: contactName,
                    phone,
                    email,
                    address,
                    payment_terms: paymentTerms,
                    credit_limit: (await this._canReadSupFinance()) ? creditLimit : existing.credit_limit,
                    certs,
                    is_active: payload.isActive !== undefined ? Boolean(payload.isActive) : existing.is_active,
                    note,
                    updated_at: new Date().toISOString()
                };
                savedSupplier = suppliers[idx];
            } else {
                if (suppliers.some(s => String(s.code || '').toUpperCase() === code)) {
                    throw new Error(`Mã nhà cung cấp "${code}" đã tồn tại trên hệ thống.`);
                }
                if (taxId && suppliers.some(s => String(s.tax_id || '').trim() === taxId)) {
                    throw new Error(`Mã số thuế "${taxId}" đã tồn tại trên hệ thống.`);
                }

                const newId = suppliers.length > 0 ? (Math.max(...suppliers.map(s => Number(s.id) || 0)) + 1) : 1;
                savedSupplier = {
                    id: newId,
                    code,
                    name,
                    short_name: name.split(' ').slice(-2).join(' '),
                    tax_id: taxId,
                    category,
                    contact_name: contactName,
                    phone,
                    email,
                    address,
                    payment_terms: paymentTerms,
                    credit_limit: creditLimit,
                    certs,
                    contract_date: new Date().toISOString().split('T')[0],
                    is_active: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
                    items_supplied: [],
                    note,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                suppliers.push(savedSupplier);
            }

            localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
            return savedSupplier;
        },

        exportSuppliersExcel: async function (filters = {}) {
            await this._requireSupAccess('export');
            await simulateNetworkDelay(150);
            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const canFinance = await this._canReadSupFinance();
            const res = await this.getSuppliers({ ...filters, page: 1, pageSize: 500 });
            const suppliers = res.filteredAll || res.data || [];
            const allOrders = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS) || '[]');
            const receivedOrders = this._filterOrdersByPeriod(
                allOrders.filter(o => this._isReceivedPo(o)),
                filters,
                res.latestDataMonth
            );

            const matchedOrders = receivedOrders.filter(o => suppliers.some(s => this._matchSupplierPo(o, s)));
            const currentAdmin = JSON.parse(localStorage.getItem('reve_admin_user') || 'null');
            const actor = currentAdmin?.fullName || currentAdmin?.username || 'Quản trị viên';
            const now = new Date();
            const pad2 = n => String(n).padStart(2, '0');
            const exportedAt = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const metaLine = `Ngày xuất: ${exportedAt} | Người xuất: ${actor} | Số NCC theo bộ lọc: ${suppliers.length} | Ngày chốt dữ liệu: ${res.dataCutoffDate}`;

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = now;

            // SHEET 1: DANH SÁCH NHÀ CUNG CẤP
            const h1 = ['STT', 'Mã NCC', 'Tên nhà cung cấp', 'Mã số thuế', 'Nhóm hàng cung ứng', 'Người liên hệ', 'Số điện thoại', 'Điều khoản thanh toán'];
            if (canFinance) h1.push('Hạn mức công nợ (đ)', 'Tổng nhập trong kỳ (đ)');
            h1.push('Lần nhập gần nhất', 'Trạng thái');

            const sh1 = this._initReveExcelSheet(workbook, 'Danh sách NCC', 'DANH SÁCH NHÀ CUNG CẤP ĐỐI TÁC — RÊVE CAFÉ & TEA', metaLine, h1);
            suppliers.forEach((s, idx) => {
                const rowVals = [
                    idx + 1,
                    String(s.code || ''),
                    s.name || '',
                    String(s.tax_id || ''),
                    s.category || '',
                    s.contact_name || '',
                    String(s.phone || ''),
                    s.payment_terms || 'Chưa thiết lập'
                ];
                if (canFinance) {
                    rowVals.push(s.credit_limit != null ? Number(s.credit_limit) : null);
                    rowVals.push(Number(s.total_spend || 0));
                }
                rowVals.push(s.last_po_date || 'Chưa phát sinh');
                rowVals.push(s.is_active !== false ? 'Đang hợp tác' : 'Ngừng hợp tác');

                const r = sh1.addRow(rowVals);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).numFmt = '@';
                    r.getCell(4).numFmt = '@';
                    r.getCell(7).numFmt = '@';
                    if (canFinance) {
                        r.getCell(9).numFmt = '#,##0 "đ"';
                        r.getCell(10).numFmt = '#,##0 "đ"';
                    }
                }
            });
            this._finalizeReveExcelSheet(sh1, { minWidths: { 1: 6, 2: 16, 3: 36, 4: 15, 5: 24, 6: 20, 7: 15, 8: 22 } });

            // SHEET 2: HÀNG HÓA & GIÁ NHẬP
            const h2 = ['STT', 'Mã NCC', 'Nhà cung cấp', 'Mã NVL', 'Tên nguyên vật liệu', 'Quy cách', 'ĐVT nhập', 'Quy đổi'];
            if (canFinance) h2.push('Đơn giá niêm yết (đ)', 'Đơn giá quy đổi cơ sở (đ)');
            h2.push('Ngày hiệu lực');
            const sh2 = this._initReveExcelSheet(workbook, 'Hàng hóa & Giá nhập', 'DANH MỤC HÀNG HÓA & ĐƠN GIÁ CUNG ỨNG', metaLine, h2);
            let rowIdx2 = 0;
            suppliers.forEach(s => {
                (s.items_supplied || []).forEach(item => {
                    rowIdx2++;
                    const conv = Number(item.conversion_factor) || 1;
                    const eqPrice = item.equivalent_price_per_base != null ? Number(item.equivalent_price_per_base) : (Number(item.current_price || 0) / conv);
                    const rowVals = [
                        rowIdx2,
                        String(s.code || ''),
                        s.name || '',
                        String(item.material_code || ''),
                        item.material_name || '',
                        item.packaging_spec || '',
                        item.purchase_unit || '',
                        `1 = ${conv} ${item.base_unit || ''}`
                    ];
                    if (canFinance) {
                        rowVals.push(Number(item.current_price || 0));
                        rowVals.push(Math.round(eqPrice));
                    }
                    rowVals.push(this._formatSupDateVi(item.effective_date) || '');
                    const r = sh2.addRow(rowVals);
                    if (r && typeof r.getCell === 'function') {
                        r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                        r.getCell(2).numFmt = '@';
                        r.getCell(4).numFmt = '@';
                        if (canFinance) {
                            r.getCell(9).numFmt = '#,##0 "đ"';
                            r.getCell(10).numFmt = '#,##0 "đ"';
                        }
                    }
                });
            });
            this._finalizeReveExcelSheet(sh2, { minWidths: { 1: 6, 2: 16, 3: 32, 4: 16, 5: 32, 6: 24, 7: 12, 8: 14 } });

            // SHEET 3: LỊCH SỬ PHIẾU NHẬP KHO (PO)
            const h3 = ['STT', 'Mã phiếu PO', 'Ngày nhập', 'Mã NCC', 'Nhà cung cấp', 'Chi nhánh nhận', 'Số mặt hàng'];
            if (canFinance) h3.push('Tổng giá trị (đ)');
            h3.push('Trạng thái');
            const sh3 = this._initReveExcelSheet(workbook, 'Lịch sử phiếu nhập', 'LỊCH SỬ PHIẾU NHẬP KHO THEO BỘ LỌC', metaLine, h3);
            matchedOrders.forEach((o, idx) => {
                const matchedSup = suppliers.find(s => this._matchSupplierPo(o, s));
                const rowVals = [
                    idx + 1,
                    String(o.po_code || ''),
                    this._formatSupDateVi(o.received_at || o.ordered_at),
                    String(matchedSup ? matchedSup.code : (o.supplier_code || '')),
                    o.supplier_name || '',
                    o.branch_name || '',
                    Number(o.total_items || 1)
                ];
                if (canFinance) rowVals.push(Number(o.total_amount || 0));
                rowVals.push(this._isReceivedPo(o) ? 'Đã nhập kho' : String(o.status || ''));

                const r = sh3.addRow(rowVals);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).numFmt = '@';
                    r.getCell(4).numFmt = '@';
                    if (canFinance) r.getCell(8).numFmt = '#,##0 "đ"';
                }
            });
            this._finalizeReveExcelSheet(sh3, { minWidths: { 1: 6, 2: 24, 3: 14, 4: 16, 5: 34, 6: 22, 7: 14 } });

            // SHEET 4: TỔNG HỢP HIỆU QUẢ CUNG ỨNG
            const h4 = ['STT', 'Mã NCC', 'Nhà cung cấp', 'Số phiếu đã nhận trong kỳ'];
            if (canFinance) h4.push('Tổng giá trị nhập trong kỳ (đ)');
            h4.push('Lần nhập gần nhất', 'Trạng thái hợp tác');
            const sh4 = this._initReveExcelSheet(workbook, 'Tổng hợp hiệu quả', 'TỔNG HỢP GIAO DỊCH NHÀ CUNG CẤP TRONG KỲ', metaLine, h4);
            suppliers.forEach((s, idx) => {
                const rowVals = [idx + 1, String(s.code || ''), s.name || '', Number(s.total_pos || 0)];
                if (canFinance) rowVals.push(Number(s.total_spend || 0));
                rowVals.push(s.last_po_date || 'Chưa phát sinh');
                rowVals.push(s.is_active !== false ? 'Đang hợp tác' : 'Ngừng hợp tác');
                const r = sh4.addRow(rowVals);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).numFmt = '@';
                    if (canFinance) r.getCell(5).numFmt = '#,##0 "đ"';
                }
            });
            this._finalizeReveExcelSheet(sh4, { minWidths: { 1: 6, 2: 16, 3: 36, 4: 22, 5: 24, 6: 18, 7: 18 } });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
            const fileName = `REVE_NhaCungCap_${stamp}.xlsx`;

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            return { success: true, fileName, sheetCount: 4 };
        },

        // 10. QUẢN LÝ NHÂN SỰ & PHÂN CA (FE-05J)
        // ========================================================
        ensureEmployeesLoaded: async function (forceReload = false) {
            const empStored = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
            const shiftsStored = localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS);
            const attStored = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);

            // Reload if empty, less than 60 employees, or forced
            const needsReload = forceReload || !empStored || !shiftsStored || !attStored ||
                (() => {
                    try {
                        const parsed = JSON.parse(empStored);
                        return !Array.isArray(parsed) || parsed.length < 60;
                    } catch (e) { return true; }
                })();

            if (needsReload) {
                try {
                    const res = await fetch('/admin/data/employees_master.json?v=' + Date.now());
                    if (res.ok) {
                        const data = await res.json();
                        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(data.employees || []));
                        localStorage.setItem(STORAGE_KEYS.WORK_SHIFTS, JSON.stringify(data.shifts || []));
                        localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(data.attendance || []));
                        return data;
                    }
                } catch (e) {
                    console.warn('Lỗi tải employees_master.json từ server:', e);
                }
            }

            return {
                employees: JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]'),
                shifts: JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]'),
                attendance: JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]')
            };
        },

        getEmployees: async function (filters = {}) {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            let employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');

            // Overall KPIs for the entire chain
            const totalChainEmployees = employees.length;
            const totalChainBranchStaff = employees.filter(e => e.role_code !== 'HQ_ADMIN').length;
            const totalChainFullTime = employees.filter(e => e.emp_type_code === 'FULL_TIME').length;
            const totalChainPartTime = employees.filter(e => e.emp_type_code === 'PART_TIME').length;

            // 1. Lọc theo chi nhánh hoặc hội sở
            let branchFiltered = employees;
            if (filters.branchId && filters.branchId !== 'all') {
                if (filters.branchId === 'hq') {
                    branchFiltered = employees.filter(e => e.role_code === 'HQ_ADMIN' || e.branch_id === 'hq' || !e.branch_id);
                } else {
                    const bId = Number(filters.branchId);
                    branchFiltered = employees.filter(e => Number(e.branch_id) === bId);
                }
            }

            // Scope-aware KPIs (Section IV Prompt Requirement)
            const scopeTotal = branchFiltered.length;
            const scopeActive = branchFiltered.filter(e => e.status !== 'Ngừng làm việc' && e.is_active !== false).length;
            const scopeFullTime = branchFiltered.filter(e => e.emp_type_code === 'FULL_TIME').length;
            const scopePartTime = branchFiltered.filter(e => e.emp_type_code === 'PART_TIME').length;

            let resultList = branchFiltered;

            // 2. Lọc theo chức vụ
            if (filters.roleCode && filters.roleCode !== 'all') {
                resultList = resultList.filter(e => e.role_code === filters.roleCode);
            }

            // 3. Lọc theo hình thức làm việc
            if (filters.empType && filters.empType !== 'all') {
                resultList = resultList.filter(e => e.emp_type_code === filters.empType);
            }

            // 4. Lọc theo trạng thái
            if (filters.status && filters.status !== 'all') {
                if (filters.status === 'ACTIVE') {
                    resultList = resultList.filter(e => e.status === 'Đang làm việc' || e.is_active === true);
                } else if (filters.status === 'ON_LEAVE') {
                    resultList = resultList.filter(e => e.status === 'Nghỉ phép');
                } else if (filters.status === 'TERMINATED') {
                    resultList = resultList.filter(e => e.status === 'Ngừng làm việc' || e.is_active === false);
                }
            }

            // 5. Tìm kiếm (Mã NV, Họ tên, SĐT, Email, Chức danh)
            if (filters.search) {
                const q = filters.search.toLowerCase().trim();
                resultList = resultList.filter(e =>
                    (e.code || '').toLowerCase().includes(q) ||
                    (e.name || '').toLowerCase().includes(q) ||
                    (e.phone || '').includes(q) ||
                    (e.email || '').toLowerCase().includes(q) ||
                    (e.job_title || '').toLowerCase().includes(q) ||
                    (e.branch_name || '').toLowerCase().includes(q)
                );
            }

            const total = resultList.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 10;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = resultList.slice(start, start + pageSize);

            return {
                data: paginated,
                total,
                page,
                pageSize,
                totalPages,
                totalEmployees: scopeTotal,
                activeEmployees: scopeActive,
                fullTimeCount: scopeFullTime,
                partTimeCount: scopePartTime,
                branchStaff: totalChainBranchStaff,
                chainTotal: totalChainEmployees
            };
        },

        getEmployeeDetail: async function (id, monthFilter = '2026-11') {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            const emp = employees.find(e => Number(e.id) === Number(id) || e.code === String(id));
            if (!emp) throw new Error(`Không tìm thấy nhân viên với mã hoặc ID "${id}".`);

            const attendance = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');
            const shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');

            // Filter attendance logs for this employee
            let empAttLogs = attendance.filter(a =>
                Number(a.employee_id) === Number(emp.id) || a.employee_code === emp.code
            );

            if (monthFilter) {
                empAttLogs = empAttLogs.filter(a => (a.date || '').startsWith(monthFilter));
            }

            // Summary stats for Tab 3 in detail modal
            const totalShiftsAssigned = empAttLogs.length > 0 ? empAttLogs.length : (emp.emp_type_code === 'FULL_TIME' ? 24 : 12);
            const totalShiftsCompleted = empAttLogs.filter(a => a.status === 'COMPLETED').length;
            const totalHoursActual = empAttLogs.reduce((sum, a) => sum + (Number(a.actual_hours) || 0), 0);

            return {
                employee: emp,
                attendanceLogs: empAttLogs,
                shiftStats: {
                    assigned: totalShiftsAssigned,
                    completed: totalShiftsCompleted,
                    hoursActual: totalHoursActual.toFixed(1),
                    scheduledHours: emp.emp_type_code === 'FULL_TIME' ? 176 : 96
                }
            };
        },

        saveEmployee: async function (payload) {
            await simulateNetworkDelay(100);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            let savedEmp = null;

            const roleMap = {
                'HQ_ADMIN': 'Ban Quản Trị Hội Sở',
                'STORE_MANAGER': 'Cửa Hàng Trưởng',
                'SHIFT_LEADER': 'Trưởng Ca Vận Hành',
                'BARISTA': 'Barista Chuyên Nghiệp',
                'CASHIER': 'Thu Ngân & Phục Vụ',
                'WAREHOUSE_STAFF': 'Quản Lý Kho Hàng'
            };

            const branchDisplayMap = {
                1: 'HCM-01: Võ Văn Ngân (Thủ Đức)',
                2: 'HCM-02: Lê Thánh Tôn (Quận 1)',
                3: 'HCM-03: Phan Văn Trị (Gò Vấp)',
                4: 'HN-01: Xuân Thủy (Cầu Giấy)',
                5: 'DN-01: Bạch Đằng (Hải Châu)',
                6: 'HN-02: Tràng Tiền (Hoàn Kiếm)',
                'hq': 'Văn Phòng Hội Sở (Headquarters)'
            };

            const branchCodeMap = {
                1: 'HCM-01', 2: 'HCM-02', 3: 'HCM-03', 4: 'HN-01', 5: 'DN-01', 6: 'HN-02', 'hq': 'HQ'
            };

            // Check duplicate code if adding new or changing code
            const codeToSave = (payload.code || '').trim().toUpperCase();
            if (!codeToSave) throw new Error('Mã nhân viên là bắt buộc.');
            const dupCode = employees.find(e => e.code === codeToSave && Number(e.id) !== Number(payload.id));
            if (dupCode) throw new Error(`Mã nhân viên "${codeToSave}" đã tồn tại trên hệ thống.`);

            if (payload.id) {
                // Cập nhật nhân viên hiện có
                const idx = employees.findIndex(e => Number(e.id) === Number(payload.id));
                if (idx === -1) throw new Error('Không tìm thấy nhân viên để cập nhật.');

                const old = employees[idx];
                const bId = payload.branchId === 'hq' ? 'hq' : Number(payload.branchId);
                const roleCode = payload.roleCode || old.role_code;
                const jobTitle = roleMap[roleCode] || old.job_title;

                // Check if branch or role changed to record assignment history
                let newHistory = old.assignment_history ? [...old.assignment_history] : [];
                if (old.branch_id !== bId || old.role_code !== roleCode) {
                    newHistory.unshift({
                        effective_date: new Date().toISOString().split('T')[0],
                        branch_code: branchCodeMap[bId] || 'CN',
                        branch_name: branchDisplayMap[bId] || 'Chi nhánh',
                        role_title: jobTitle,
                        note: payload.note || 'Điều chuyển nhân sự nội bộ hệ thống'
                    });
                }

                employees[idx] = {
                    ...old,
                    code: codeToSave,
                    name: payload.name || old.name,
                    gender: payload.gender || old.gender || 'Nam',
                    dob: payload.dob || old.dob || '1998-01-01',
                    phone: payload.phone || old.phone,
                    email: payload.email || old.email,
                    role_code: roleCode,
                    job_title: jobTitle,
                    department: bId === 'hq' ? 'Văn Phòng Hội Sở' : 'Vận Hành Cửa Hàng',
                    branch_id: bId,
                    branch_code: branchCodeMap[bId] || 'HQ',
                    branch_name: branchDisplayMap[bId] || old.branch_name,
                    emp_type_code: payload.empTypeCode || old.emp_type_code,
                    employment_type: payload.empTypeCode === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)',
                    hourly_wage: Number(payload.hourlyWage || old.hourly_wage || 38000),
                    hire_date: payload.hireDate || old.hire_date,
                    status: payload.status === 'ACTIVE' ? 'Đang làm việc' : (payload.status === 'ON_LEAVE' ? 'Nghỉ phép' : 'Ngừng làm việc'),
                    is_active: payload.status === 'ACTIVE',
                    assignment_history: newHistory,
                    note: payload.note || old.note,
                    updated_at: new Date().toISOString()
                };
                savedEmp = employees[idx];
            } else {
                // Thêm mới nhân viên
                const newId = employees.length > 0 ? (Math.max(...employees.map(e => Number(e.id) || 0)) + 1) : 1;
                const bId = payload.branchId === 'hq' ? 'hq' : Number(payload.branchId || 1);
                const roleCode = payload.roleCode || 'BARISTA';
                const jobTitle = roleMap[roleCode] || 'Barista Chuyên Nghiệp';
                const hireDate = payload.hireDate || new Date().toISOString().split('T')[0];

                savedEmp = {
                    id: newId,
                    code: codeToSave,
                    name: payload.name,
                    gender: payload.gender || 'Nam',
                    dob: payload.dob || '1999-01-01',
                    phone: payload.phone,
                    email: payload.email,
                    role_code: roleCode,
                    job_title: jobTitle,
                    department: bId === 'hq' ? 'Văn Phòng Hội Sở' : 'Vận Hành Cửa Hàng',
                    branch_id: bId,
                    branch_code: branchCodeMap[bId] || 'HQ',
                    branch_name: branchDisplayMap[bId] || 'Chi nhánh ' + bId,
                    emp_type_code: payload.empTypeCode || 'FULL_TIME',
                    employment_type: payload.empTypeCode === 'FULL_TIME' ? 'Toàn thời gian (Full-time)' : 'Bán thời gian (Part-time)',
                    hourly_wage: Number(payload.hourlyWage || 38000),
                    monthly_hours_est: payload.empTypeCode === 'FULL_TIME' ? 176 : 96,
                    hire_date: hireDate,
                    status: payload.status === 'ACTIVE' ? 'Đang làm việc' : (payload.status === 'ON_LEAVE' ? 'Nghỉ phép' : 'Ngừng làm việc'),
                    is_active: payload.status === 'ACTIVE',
                    rating: 4.8,
                    ontime_rate: 98.5,
                    direct_manager: bId === 'hq' ? 'NV-001: Nguyễn Hoàng Long (CEO)' : 'Quản Lý Cửa Hàng Chi Nhánh',
                    assignment_history: [
                        {
                            effective_date: hireDate,
                            branch_code: branchCodeMap[bId] || 'CN',
                            branch_name: branchDisplayMap[bId] || 'Chi nhánh',
                            role_title: jobTitle,
                            note: payload.note || 'Tuyển dụng mới gia nhập chuỗi Rêve'
                        }
                    ],
                    performance: {
                        completed_shifts: 0,
                        hours_worked: 0,
                        pos_orders_handled: null,
                        pos_revenue_handled: null,
                        shift_reliability: '100%'
                    },
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                employees.push(savedEmp);
            }

            localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));

            this.logActivity({
                actionType: payload.id ? 'UPDATE_EMPLOYEE' : 'CREATE_EMPLOYEE',
                actionDesc: `${payload.id ? 'Cập nhật' : 'Thêm mới'} nhân sự "${savedEmp.name}" (${savedEmp.code})`,
                targetType: 'EMPLOYEE',
                targetId: savedEmp.code,
                result: 'SUCCESS'
            });

            return savedEmp;
        },

        terminateEmployee: async function (id, reason = 'Thôi việc theo nguyện vọng cá nhân') {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');
            const idx = employees.findIndex(e => Number(e.id) === Number(id) || e.code === String(id));
            if (idx === -1) throw new Error('Không tìm thấy nhân viên.');

            const emp = employees[idx];

            // Safety checks (Section XI Prompt Requirements)
            const shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');
            const futureShifts = shifts.filter(s =>
                s.date >= new Date().toISOString().split('T')[0] &&
                s.assigned_staff && s.assigned_staff.some(st => Number(st.id) === Number(emp.id) || st.code === emp.code)
            );

            const isStoreManager = emp.role_code === 'STORE_MANAGER';

            // Mark status as 'Ngừng làm việc' without deleting historical records
            emp.status = 'Ngừng làm việc';
            emp.is_active = false;
            emp.termination_date = new Date().toISOString().split('T')[0];
            emp.termination_reason = reason;

            if (emp.assignment_history) {
                emp.assignment_history.unshift({
                    effective_date: emp.termination_date,
                    branch_code: emp.branch_code || 'CN',
                    branch_name: emp.branch_name || 'Chi nhánh',
                    role_title: emp.job_title,
                    note: `Ngừng làm việc: ${reason}`
                });
            }

            employees[idx] = emp;
            localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));

            this.logActivity({
                actionType: 'TERMINATE_EMPLOYEE',
                actionDesc: `Chuyển trạng thái nhân sự "${emp.name}" (${emp.code}) sang "Ngừng làm việc"`,
                targetType: 'EMPLOYEE',
                targetId: emp.code,
                result: 'SUCCESS',
                metadata: { reason, futureShiftsCount: futureShifts.length, isStoreManager }
            });

            return {
                success: true,
                employee: emp,
                futureShiftsCount: futureShifts.length,
                isStoreManager
            };
        },

        // ========================================================
        // TAB 2: PHÂN CA LÀM VIỆC (LỊCH TUẦN)
        // ========================================================
        getWorkShifts: async function (filters = {}) {
            await simulateNetworkDelay(50);
            await this.ensureEmployeesLoaded();

            let shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');

            // 1. Lọc theo chi nhánh
            if (filters.branchId && filters.branchId !== 'all') {
                const bId = Number(filters.branchId);
                shifts = shifts.filter(s => Number(s.branch_id) === bId);
            }

            // 2. Lọc theo ca làm việc (MORNING, AFTERNOON, EVENING)
            if (filters.shiftCode && filters.shiftCode !== 'all') {
                shifts = shifts.filter(s => s.shift_code === filters.shiftCode);
            }

            // 3. Lọc theo nhân viên
            if (filters.staffSearch) {
                const q = filters.staffSearch.toLowerCase().trim();
                shifts = shifts.filter(s =>
                    s.assigned_staff && s.assigned_staff.some(st =>
                        (st.name || '').toLowerCase().includes(q) ||
                        (st.code || '').toLowerCase().includes(q)
                    )
                );
            }

            // Shift KPIs
            const totalShifts = shifts.length;
            const morningShifts = shifts.filter(s => s.shift_code === 'MORNING').length;
            const afternoonShifts = shifts.filter(s => s.shift_code === 'AFTERNOON').length;
            const eveningShifts = shifts.filter(s => s.shift_code === 'EVENING').length;

            return {
                shifts,
                totalShifts,
                morningShifts,
                afternoonShifts,
                eveningShifts,
                weekLabel: filters.weekOffset === -1
                    ? 'Tuần 47 (17/11/2026 - 23/11/2026)'
                    : (filters.weekOffset === 1
                        ? 'Tuần 49 (01/12/2026 - 07/12/2026)'
                        : 'Tuần 48 (24/11/2026 - 30/11/2026)')
            };
        },

        saveShiftAssignment: async function (payload) {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            let shifts = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORK_SHIFTS) || '[]');
            const employees = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMPLOYEES) || '[]');

            const bId = Number(payload.branchId);
            const dateStr = payload.date;
            const shiftCode = payload.shiftCode;
            const staffIds = payload.staffIds || [];

            if (staffIds.length === 0) {
                throw new Error('Vui lòng chọn ít nhất một nhân sự phân công vào ca.');
            }

            // Conflict Validation (Section VII Prompt Requirements):
            // 1. Staff is inactive ("Ngừng làm việc")
            // 2. Staff is already assigned to an overlapping shift on same date
            // 3. Staff is assigned simultaneously to another branch on same date
            for (const sId of staffIds) {
                const emp = employees.find(e => Number(e.id) === Number(sId));
                if (!emp) continue;

                if (emp.status === 'Ngừng làm việc' || emp.is_active === false) {
                    throw new Error(`Nhân viên "${emp.name}" (${emp.code}) đã ngừng làm việc, không thể phân ca.`);
                }

                // Check other shifts on same date for this employee
                const conflictingShifts = shifts.filter(s =>
                    s.date === dateStr &&
                    Number(s.id) !== Number(payload.id) &&
                    s.assigned_staff && s.assigned_staff.some(st => Number(st.id) === Number(sId))
                );

                for (const cs of conflictingShifts) {
                    if (Number(cs.branch_id) !== bId) {
                        throw new Error(`Xung đột ca: Nhân viên "${emp.name}" (${emp.code}) đã được phân ca tại chi nhánh khác (${cs.branch_name}) vào ngày ${dateStr}.`);
                    }
                    if (cs.shift_code === shiftCode) {
                        throw new Error(`Trùng ca: Nhân viên "${emp.name}" (${emp.code}) đã có lịch trong cùng ca ${cs.shift_name} ngày ${dateStr}.`);
                    }
                }
            }

            const shiftNameMap = {
                'MORNING': { name: 'Ca Sáng (06:30 - 15:00)', start: '06:30', end: '15:00' },
                'AFTERNOON': { name: 'Ca Chiều (11:30 - 18:30)', start: '11:30', end: '18:30' },
                'EVENING': { name: 'Ca Tối (14:30 - 23:00)', start: '14:30', end: '23:00' }
            };

            const branchDisplayMap = {
                1: 'HCM-01: Võ Văn Ngân (Thủ Đức)',
                2: 'HCM-02: Lê Thánh Tôn (Quận 1)',
                3: 'HCM-03: Phan Văn Trị (Gò Vấp)',
                4: 'HN-01: Xuân Thủy (Cầu Giấy)',
                5: 'DN-01: Bạch Đằng (Hải Châu)',
                6: 'HN-02: Tràng Tiền (Hoàn Kiếm)'
            };

            const assignedStaffObjs = staffIds.map(sId => {
                const emp = employees.find(e => Number(e.id) === Number(sId));
                return {
                    id: emp.id,
                    code: emp.code,
                    name: emp.name,
                    role: emp.job_title
                };
            });

            const shiftMeta = shiftNameMap[shiftCode] || { name: 'Ca làm việc', start: '07:00', end: '15:00' };

            let savedShift = null;
            if (payload.id) {
                const idx = shifts.findIndex(s => Number(s.id) === Number(payload.id));
                if (idx !== -1) {
                    shifts[idx] = {
                        ...shifts[idx],
                        branch_id: bId,
                        branch_name: branchDisplayMap[bId] || shifts[idx].branch_name,
                        date: dateStr,
                        shift_code: shiftCode,
                        shift_name: shiftMeta.name,
                        start_time: shiftMeta.start,
                        end_time: shiftMeta.end,
                        headcount_target: Number(payload.headcount || staffIds.length),
                        headcount_actual: staffIds.length,
                        assigned_staff: assignedStaffObjs
                    };
                    savedShift = shifts[idx];
                }
            } else {
                const newId = shifts.length > 0 ? (Math.max(...shifts.map(s => Number(s.id) || 0)) + 1) : 20001;
                savedShift = {
                    id: newId,
                    branch_id: bId,
                    branch_code: `REV-CN${bId}`,
                    branch_name: branchDisplayMap[bId] || 'Chi nhánh ' + bId,
                    date: dateStr,
                    shift_code: shiftCode,
                    shift_name: shiftMeta.name,
                    start_time: shiftMeta.start,
                    end_time: shiftMeta.end,
                    status: 'ACTIVE',
                    headcount_target: Number(payload.headcount || staffIds.length),
                    headcount_actual: staffIds.length,
                    assigned_staff: assignedStaffObjs
                };
                shifts.push(savedShift);
            }

            localStorage.setItem(STORAGE_KEYS.WORK_SHIFTS, JSON.stringify(shifts));

            this.logActivity({
                actionType: payload.id ? 'UPDATE_SHIFT' : 'ASSIGN_SHIFT',
                actionDesc: `Phân công ca ${savedShift.shift_name} ngày ${savedShift.date} tại ${savedShift.branch_name} (${savedShift.assigned_staff.length} nhân sự)`,
                targetType: 'WORK_SHIFT',
                targetId: String(savedShift.id),
                result: 'SUCCESS'
            });

            return savedShift;
        },

        // ========================================================
        // TAB 3: CHẤM CÔNG (ATTENDANCE) & ĐIỀU CHỈNH
        // ========================================================
        getAttendanceLogs: async function (filters = {}) {
            await simulateNetworkDelay(60);
            await this.ensureEmployeesLoaded();

            let records = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');

            // 1. Lọc theo chi nhánh
            if (filters.branchId && filters.branchId !== 'all') {
                const bId = Number(filters.branchId);
                records = records.filter(r => Number(r.branch_id) === bId);
            }

            // 2. Lọc theo trạng thái chấm công
            if (filters.status && filters.status !== 'all') {
                records = records.filter(r => r.status === filters.status);
            }

            // 3. Lọc theo ngày
            if (filters.date && filters.date !== 'all') {
                records = records.filter(r => r.date === filters.date);
            }

            // 4. Tìm kiếm (Mã, Tên)
            if (filters.search) {
                const q = filters.search.toLowerCase().trim();
                records = records.filter(r =>
                    (r.employee_name || '').toLowerCase().includes(q) ||
                    (r.employee_code || '').toLowerCase().includes(q)
                );
            }

            // 4 KPIs (Section VIII Prompt Requirements)
            const totalAssigned = records.length;
            const completed = records.filter(r => r.status === 'COMPLETED').length;
            const totalActualHours = records.reduce((sum, r) => sum + (Number(r.actual_hours) || 0), 0);
            const anomalies = records.filter(r => ['LATE', 'EARLY_LEAVE', 'MISSING_CLOCK_OUT', 'ABSENT'].includes(r.status)).length;

            return {
                records,
                totalAssigned,
                completed,
                totalActualHours: totalActualHours.toFixed(1),
                anomalies
            };
        },

        adjustAttendance: async function (payload) {
            await simulateNetworkDelay(80);
            await this.ensureEmployeesLoaded();

            let records = JSON.parse(localStorage.getItem(STORAGE_KEYS.ATTENDANCE) || '[]');
            const idx = records.findIndex(r => Number(r.id) === Number(payload.id));
            if (idx === -1) throw new Error('Không tìm thấy bản ghi chấm công để điều chỉnh.');

            const reason = (payload.reason || '').trim();
            if (!reason) {
                throw new Error('Lý do điều chỉnh chấm công là bắt buộc (theo quy chuẩn kiểm toán nhân sự).');
            }

            const rec = records[idx];
            const beforeVal = {
                clock_in: rec.clock_in,
                clock_out: rec.clock_out,
                status: rec.status,
                actual_hours: rec.actual_hours
            };

            const newIn = payload.clockIn || rec.clock_in;
            const newOut = payload.clockOut || rec.clock_out;
            const newStatus = payload.status || 'COMPLETED';

            // Calculate actual hours
            let calculatedHours = rec.scheduled_hours || 8.0;
            if (newIn && newOut && newIn !== '—' && newOut !== '—') {
                try {
                    const [inH, inM] = newIn.split(':').map(Number);
                    const [outH, outM] = newOut.split(':').map(Number);
                    let diffMinutes = (outH * 60 + outM) - (inH * 60 + inM);
                    if (diffMinutes < 0) diffMinutes += 24 * 60; // Ca qua ngày
                    calculatedHours = Number((diffMinutes / 60).toFixed(2));
                } catch (e) { }
            }

            const statusLabelMap = {
                'COMPLETED': 'Đã hoàn thành',
                'LATE': 'Đi muộn',
                'EARLY_LEAVE': 'Về sớm',
                'MISSING_CLOCK_OUT': 'Thiếu giờ ra',
                'ABSENT': 'Vắng mặt có phép'
            };

            // Audit log entry (Section VIII Prompt Requirements: có lý do, giá trị trước/sau, người thực hiện, thời gian)
            const auditEntry = {
                timestamp: new Date().toISOString(),
                performer: payload.performer || 'Quản Trị Viên (Super Admin)',
                reason: reason,
                before: beforeVal,
                after: {
                    clock_in: newIn,
                    clock_out: newOut,
                    status: newStatus,
                    actual_hours: calculatedHours
                }
            };

            rec.clock_in = newIn;
            rec.clock_out = newOut;
            rec.status = newStatus;
            rec.status_label = statusLabelMap[newStatus] || newStatus;
            rec.actual_hours = calculatedHours;
            rec.note = `Điều chỉnh bởi ${auditEntry.performer}: ${reason}`;

            if (!rec.audit_logs) rec.audit_logs = [];
            rec.audit_logs.unshift(auditEntry);

            records[idx] = rec;
            localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));

            this.logActivity({
                actionType: 'ADJUST_ATTENDANCE',
                actionDesc: `Điều chỉnh chấm công nhân sự "${rec.employee_name}" (${rec.employee_code}) ngày ${rec.date}: ${reason}`,
                targetType: 'ATTENDANCE_LOG',
                targetId: String(rec.id),
                result: 'SUCCESS',
                metadata: { before: beforeVal, after: auditEntry.after, reason }
            });

            return rec;
        },

        // ========================================================
        // EXCEL EXPORTS (DANH SÁCH NHÂN SỰ, LỊCH CA, BẢNG CHẤM CÔNG)
        // ========================================================
        exportEmployeesExcel: async function (activeTab = 'staff') {
            await simulateNetworkDelay(120);

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            const todayStr = new Date().toISOString().split('T')[0];
            let fileName = '';

            if (activeTab === 'shifts') {
                // Xuất Lịch Phân Ca
                const { shifts, weekLabel } = await this.getWorkShifts();
                const sheet = workbook.addWorksheet('Lịch Phân Ca');

                sheet.mergeCells('A1:G1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = `LỊCH PHÂN CA LÀM VIỆC CHUỖI RÊVE CAFÉ & TEA - ${weekLabel.toUpperCase()}`;
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Ngày Làm Việc', 'Chi Nhánh', 'Ca Làm Việc', 'Khung Giờ', 'Nhân Sự Phân Công', 'Trạng Thái'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                shifts.forEach((s, idx) => {
                    const staffNames = (s.assigned_staff || []).map(st => `${st.name} (${st.role})`).join('; ');
                    const r = sheet.addRow([
                        idx + 1,
                        s.date,
                        s.branch_name,
                        s.shift_name,
                        `${s.start_time} - ${s.end_time}`,
                        staffNames,
                        s.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Đang áp dụng'
                    ]);
                    r.alignment = { vertical: 'middle' };
                    r.getCell(1).alignment = { horizontal: 'center' };
                    r.getCell(2).alignment = { horizontal: 'center' };
                    r.getCell(5).alignment = { horizontal: 'center' };
                    r.getCell(7).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 14 }, { width: 28 }, { width: 24 }, { width: 18 }, { width: 45 }, { width: 16 }
                ];

                fileName = `reve_lich_phan_ca_${todayStr}.xlsx`;

            } else if (activeTab === 'attendance') {
                // Xuất Bảng Chấm Công
                const { records } = await this.getAttendanceLogs();
                const sheet = workbook.addWorksheet('Bảng Chấm Công');

                sheet.mergeCells('A1:I1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = `BẢNG CHẤM CÔNG NHÂN SỰ CHUỖI RÊVE CAFÉ & TEA (THÁNG 11/2026)`;
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Mã NV', 'Họ Và Tên', 'Chi Nhánh', 'Ngày', 'Ca Làm Việc', 'Giờ Vào', 'Giờ Ra', 'Giờ Thực Tế', 'Trạng Thái', 'Ghi Chú'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                records.forEach((r, idx) => {
                    const row = sheet.addRow([
                        idx + 1,
                        r.employee_code,
                        r.employee_name,
                        r.branch_name,
                        r.date,
                        r.shift_name,
                        r.clock_in,
                        r.clock_out,
                        Number(r.actual_hours || 0),
                        r.status_label || r.status,
                        r.note || ''
                    ]);
                    row.alignment = { vertical: 'middle' };
                    row.getCell(1).alignment = { horizontal: 'center' };
                    row.getCell(2).alignment = { horizontal: 'center' };
                    row.getCell(5).alignment = { horizontal: 'center' };
                    row.getCell(7).alignment = { horizontal: 'center' };
                    row.getCell(8).alignment = { horizontal: 'center' };
                    row.getCell(9).alignment = { horizontal: 'right' };
                    row.getCell(10).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 12 }, { width: 22 }, { width: 26 }, { width: 14 }, { width: 22 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 18 }, { width: 35 }
                ];

                fileName = `reve_bang_cham_cong_${todayStr}.xlsx`;

            } else {
                // Xuất Danh Sách Nhân Sự
                const { data } = await this.getEmployees({ page: 1, pageSize: 200 });
                const sheet = workbook.addWorksheet('Danh Sách Nhân Sự');

                sheet.mergeCells('A1:J1');
                const titleRow = sheet.getRow(1);
                titleRow.getCell(1).value = 'DANH SÁCH NHÂN SỰ CHUỖI RÊVE CAFÉ & TEA (60 NHÂN SỰ GỐC)';
                titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
                titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                titleRow.height = 30;

                sheet.addRow([]);

                const headerRow = sheet.addRow([
                    'STT', 'Mã NV', 'Họ Và Tên', 'Giới Tính', 'Chức Danh & Vị Trí', 'Chi Nhánh Làm Việc', 'Hình Thức', 'Ngày Vào Làm', 'Đánh Giá', 'Trạng Thái'
                ]);
                headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
                headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
                headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
                headerRow.height = 24;

                data.forEach((e, idx) => {
                    const row = sheet.addRow([
                        idx + 1,
                        e.code,
                        e.name,
                        e.gender || 'Nam',
                        e.job_title,
                        e.branch_name,
                        e.emp_type_code === 'FULL_TIME' ? 'Full-Time' : 'Part-Time',
                        e.hire_date || '',
                        `${e.rating || 4.8}★`,
                        e.status
                    ]);
                    row.alignment = { vertical: 'middle' };
                    row.getCell(1).alignment = { horizontal: 'center' };
                    row.getCell(2).alignment = { horizontal: 'center' };
                    row.getCell(4).alignment = { horizontal: 'center' };
                    row.getCell(7).alignment = { horizontal: 'center' };
                    row.getCell(8).alignment = { horizontal: 'center' };
                    row.getCell(9).alignment = { horizontal: 'center' };
                    row.getCell(10).alignment = { horizontal: 'center' };
                });

                sheet.columns = [
                    { width: 6 }, { width: 12 }, { width: 22 }, { width: 12 }, { width: 26 }, { width: 28 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 16 }
                ];

                fileName = `reve_danh_sach_nhan_su_${todayStr}.xlsx`;
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            this.logActivity({
                actionType: 'EXPORT_EXCEL_EMPLOYEES',
                actionDesc: `Xuất file Excel "${fileName}" loại "${activeTab}"`,
                targetType: 'REPORT',
                result: 'SUCCESS',
                metadata: { fileName, activeTab }
            });

            return { fileName };
        },


        // ========================================================
        // 11. BẢNG GIÁ ĐA THỊ TRƯỜNG & KÊNH BÁN (FE-05L)
        // ========================================================
        ensurePricingLoaded: async function () {
            const existingMaster = localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX);
            const existingHistory = localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY);

            if (existingMaster && existingHistory) {
                try {
                    const parsed = JSON.parse(existingMaster);
                    if (Array.isArray(parsed) && parsed.length >= 100) {
                        return {
                            items: parsed,
                            price_books: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]'),
                            price_history: JSON.parse(existingHistory)
                        };
                    }
                } catch (e) {
                    console.warn('[FE-05L] Invalid localStorage pricing cache, refreshing...', e);
                }
            }

            try {
                const res = await fetch('/admin/data/pricing_master.json?v=' + Date.now());
                if (res.ok) {
                    const data = await res.json();
                    localStorage.setItem(STORAGE_KEYS.PRICING_BOOKS, JSON.stringify(data.price_books || []));
                    localStorage.setItem(STORAGE_KEYS.PRICING_MATRIX, JSON.stringify(data.items || []));
                    localStorage.setItem(STORAGE_KEYS.PRICING_HISTORY, JSON.stringify(data.price_history || []));
                    return {
                        items: data.items || [],
                        price_books: data.price_books || [],
                        price_history: data.price_history || []
                    };
                }
            } catch (e) {
                console.warn('[FE-05L] Lỗi tải pricing_master.json từ server:', e);
            }

            return {
                items: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]'),
                price_books: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]'),
                price_history: JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]')
            };
        },

        _resolvePriceForItem: function (item, opts = {}) {
            const priceBooks = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]');
            const scope = String(opts.scope || 'ALL').toUpperCase();
            const channel = String(opts.channel || 'ALL').toUpperCase();
            const atTime = opts.atDate ? new Date(opts.atDate).getTime() : Date.now();

            const isBookEffective = (pb) => {
                if (!pb || pb.is_active === false) return false;
                if (pb.effective_from && new Date(pb.effective_from).getTime() > atTime) return false;
                if (pb.effective_to && new Date(pb.effective_to).getTime() < atTime) return false;
                return true;
            };

            const marketFromScope = (s) => {
                if (s === 'HN' || s.startsWith('HN-')) return 'HN';
                if (s === 'DN' || s.startsWith('DN-')) return 'DN';
                if (s === 'HCM' || s.startsWith('HCM-')) return 'HCM';
                return 'ALL';
            };
            const targetMarket = marketFromScope(scope);
            const isBranchScope = /^(HCM|HN|DN)-\d+$/i.test(scope);

            const candidates = [];
            // 1. Branch level (Priority 400)
            if (isBranchScope && item.branch_prices && item.branch_prices[scope] != null) {
                candidates.push({
                    priority: 400,
                    price: Number(item.branch_prices[scope]),
                    bookCode: `PB-BR-${scope}`,
                    taxRate: item.tax_rate != null ? Number(item.tax_rate) : 0.08,
                    isTaxInclusive: true,
                    scopeLabel: `Chi nhánh ${scope} — ${channel === 'WEB' ? 'Trực tuyến' : (channel === 'POS' ? 'Tại cửa hàng' : 'Tại cửa hàng / Trực tuyến')}`
                });
            }

            // 2. Channel level (Priority 300)
            if (channel !== 'ALL' && item.channel_prices && item.channel_prices[`${targetMarket}_${channel}`] != null) {
                candidates.push({
                    priority: 300,
                    price: Number(item.channel_prices[`${targetMarket}_${channel}`]),
                    bookCode: `PB-CH-${targetMarket}-${channel}`,
                    taxRate: item.tax_rate != null ? Number(item.tax_rate) : 0.08,
                    isTaxInclusive: true,
                    scopeLabel: `${targetMarket === 'HN' ? 'Hà Nội' : (targetMarket === 'DN' ? 'Đà Nẵng' : 'TP.HCM')} — ${channel === 'WEB' ? 'Trực tuyến' : 'Tại cửa hàng'}`
                });
            }

            // 3. Market level (Priority 200)
            if (targetMarket === 'HN' || targetMarket === 'DN') {
                const mktBook = priceBooks.find(pb => pb.scope_type === 'MARKET' && pb.market_code === targetMarket && isBookEffective(pb));
                const field = `${targetMarket.toLowerCase()}_${channel === 'WEB' ? 'web' : 'pos'}`;
                if (mktBook && item[field] != null) {
                    const marketName = targetMarket === 'HN' ? 'Hà Nội' : 'Đà Nẵng';
                    const chLabel = channel === 'WEB' ? 'Trực tuyến' : (channel === 'POS' ? 'Tại cửa hàng' : 'Tại cửa hàng / Trực tuyến');
                    candidates.push({
                        priority: Number(mktBook.priority) || 200,
                        price: Number(item[field]),
                        bookCode: mktBook.code,
                        taxRate: mktBook.default_tax_rate != null ? Number(mktBook.default_tax_rate) : 0.08,
                        isTaxInclusive: mktBook.is_tax_inclusive !== false,
                        scopeLabel: `${marketName} — ${chLabel}`
                    });
                }
            }

            // 4. Global Base fallback (Priority 100 - PB-BASE-2024, also used by TP.HCM)
            const baseBook = priceBooks.find(pb => pb.scope_type === 'GLOBAL_BASE' && isBookEffective(pb)) || { code: 'PB-BASE-2024', priority: 100, default_tax_rate: 0.08, is_tax_inclusive: true };
            const baseField = channel === 'WEB' ? 'hcm_web' : 'hcm_pos';
            const basePrice = item[baseField] != null ? Number(item[baseField]) : (item.hcm_pos != null ? Number(item.hcm_pos) : 0);
            let baseScopeLabel = 'Giá cơ sở (PB-BASE-2024)';
            if (targetMarket === 'HCM') {
                baseScopeLabel = `TP.HCM — ${channel === 'WEB' ? 'Trực tuyến' : (channel === 'POS' ? 'Tại cửa hàng' : 'Tại cửa hàng / Trực tuyến')} (Giá cơ sở)`;
            } else if (scope === 'ALL') {
                baseScopeLabel = channel === 'POS'
                    ? 'Giá cơ sở — Tại cửa hàng (PB-BASE-2024)'
                    : (channel === 'WEB' ? 'Giá cơ sở — Trực tuyến (PB-BASE-2024)' : 'Giá cơ sở (PB-BASE-2024)');
            }
            candidates.push({
                priority: Number(baseBook.priority) || 100,
                price: basePrice,
                bookCode: baseBook.code || 'PB-BASE-2024',
                taxRate: baseBook.default_tax_rate != null ? Number(baseBook.default_tax_rate) : 0.08,
                isTaxInclusive: baseBook.is_tax_inclusive !== false,
                scopeLabel: baseScopeLabel
            });

            candidates.sort((a, b) => b.priority - a.priority);
            return candidates[0];
        },

        getPricingItems: async function (filters = {}) {
            await simulateNetworkDelay(90);
            await this.ensurePricingLoaded();

            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) {
                this._assertServiceAccess('PRICING', 'view');
            }
            const enforced = currentAdmin ? this._enforceScope({ scope: filters.scope }) : {};
            const requestedScope = filters.scope || 'ALL';
            const scope = (enforced.branchCode && enforced.branchCode !== 'all')
                ? enforced.branchCode
                : ((enforced.marketId && enforced.marketId !== 'all') ? enforced.marketId : requestedScope);

            const allRawItems = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');
            const historyAll = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]');
            const channel = filters.channel || 'ALL';

            const mapWithScope = (m) => {
                const resolved = this._resolvePriceForItem(m, { scope, channel });
                const resolvedPrice = resolved.price;
                const cogs = Number(m.cogs || 0);
                const taxRate = m.tax_rate != null ? Number(m.tax_rate) : resolved.taxRate;
                const netRev = resolvedPrice > 0
                    ? (resolved.isTaxInclusive ? (resolvedPrice / (1 + taxRate)) : resolvedPrice)
                    : 0;
                const marginPct = (netRev > 0 && cogs > 0)
                    ? Number((((netRev - cogs) / netRev) * 100).toFixed(1))
                    : null;
                const isBelowCost = (resolvedPrice > 0 && cogs > 0 && resolvedPrice < cogs);

                return {
                    ...m,
                    display_price: resolvedPrice,
                    display_scope: resolved.scopeLabel,
                    resolved_book: resolved.bookCode,
                    resolved_priority: resolved.priority,
                    resolved_tax_rate: taxRate,
                    display_cogs: cogs,
                    margin_pct: marginPct,
                    is_below_cost: isBelowCost,
                    missing_cogs: cogs <= 0
                };
            };

            // KPIs theo phạm vi quyền & thị trường/chi nhánh (không bị sai lệch bởi bộ lọc tìm kiếm/danh mục cục bộ)
            const scopeItems = allRawItems.map(mapWithScope);
            const upcomingFromHistory = historyAll.filter(h => h.status === 'UPCOMING').length;
            const scopeKpis = {
                activeSkus: scopeItems.filter(m => m.display_price > 0).length,
                skuCount: scopeItems.filter(m => m.item_type === 'SKU').length,
                toppingCount: scopeItems.filter(m => m.item_type === 'TOPPING').length,
                comboCount: scopeItems.filter(m => m.item_type === 'COMBO').length,
                upcomingCount: scopeItems.filter(m => m.status === 'UPCOMING').length + upcomingFromHistory,
                missingCount: scopeItems.filter(m => !m.display_price || m.display_price <= 0).length,
                belowCostCount: scopeItems.filter(m => m.is_below_cost).length,
                missingCogsCount: scopeItems.filter(m => m.missing_cogs).length
            };

            let items = allRawItems.slice();

            // 3. Lọc theo Danh Mục
            if (filters.category && filters.category !== 'ALL') {
                const catLower = filters.category.toLowerCase();
                items = items.filter(m => (m.category || '').toLowerCase().includes(catLower));
            }

            // 4. Lọc theo Loại Mặt Hàng
            if (filters.itemType && filters.itemType !== 'ALL') {
                items = items.filter(m => m.item_type === filters.itemType);
            }

            // 5. Lọc theo Trạng Thái
            if (filters.status && filters.status !== 'ALL') {
                items = items.filter(m => (m.status || 'ACTIVE') === filters.status);
            }

            // 6. Tìm kiếm theo từ khóa
            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                items = items.filter(m =>
                    (m.item_name || '').toLowerCase().includes(q) ||
                    (m.sku_code || '').toLowerCase().includes(q) ||
                    (m.category || '').toLowerCase().includes(q)
                );
            }

            const mappedItems = items.map(mapWithScope);

            const total = mappedItems.length;
            const page = Number(filters.page) || 1;
            const pageSize = Number(filters.pageSize) || 15;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const start = (page - 1) * pageSize;
            const paginated = mappedItems.slice(start, start + pageSize);

            return {
                data: paginated,
                total,
                page,
                pageSize,
                totalPages,
                kpis: scopeKpis,
                scopeKpis
            };
        },

        getPricingComparison: async function (filters = {}) {
            await simulateNetworkDelay(80);
            await this.ensurePricingLoaded();

            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PRICING', 'view');
            const enforced = currentAdmin ? this._enforceScope({}) : {};
            const grantedMarkets = (enforced.marketId && enforced.marketId !== 'all')
                ? [enforced.marketId]
                : ['HCM', 'HN', 'DN'];

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');

            if (filters.category && filters.category !== 'ALL') {
                const catLower = filters.category.toLowerCase();
                items = items.filter(m => (m.category || '').toLowerCase().includes(catLower));
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                items = items.filter(m =>
                    (m.item_name || '').toLowerCase().includes(q) ||
                    (m.sku_code || '').toLowerCase().includes(q) ||
                    (m.category || '').toLowerCase().includes(q)
                );
            }

            const matrix = items.map(m => {
                const hcmPos = grantedMarkets.includes('HCM') ? (m.hcm_pos != null && Number(m.hcm_pos) > 0 ? Number(m.hcm_pos) : null) : null;
                const hcmWeb = grantedMarkets.includes('HCM') ? (m.hcm_web != null && Number(m.hcm_web) > 0 ? Number(m.hcm_web) : null) : null;
                const hnPos = grantedMarkets.includes('HN') ? (m.hn_pos != null && Number(m.hn_pos) > 0 ? Number(m.hn_pos) : null) : null;
                const hnWeb = grantedMarkets.includes('HN') ? (m.hn_web != null && Number(m.hn_web) > 0 ? Number(m.hn_web) : null) : null;
                const dnPos = grantedMarkets.includes('DN') ? (m.dn_pos != null && Number(m.dn_pos) > 0 ? Number(m.dn_pos) : null) : null;
                const dnWeb = grantedMarkets.includes('DN') ? (m.dn_web != null && Number(m.dn_web) > 0 ? Number(m.dn_web) : null) : null;

                const prices = [hcmPos, hcmWeb, hnPos, hnWeb, dnPos, dnWeb].filter(p => p != null && p > 0);
                const minPrice = prices.length > 0 ? Math.min(...prices) : null;
                const maxPrice = prices.length > 0 ? Math.max(...prices) : null;
                const diff = (minPrice != null && maxPrice != null) ? (maxPrice - minPrice) : null;
                const diffPct = (diff != null && minPrice > 0) ? Number(((diff / minPrice) * 100).toFixed(1)) : null;

                return {
                    sku_code: m.sku_code,
                    item_name: m.item_name,
                    size: m.size || 'M',
                    category: m.category,
                    item_type: m.item_type,
                    hcm_pos: hcmPos,
                    hcm_web: hcmWeb,
                    hn_pos: hnPos,
                    hn_web: hnWeb,
                    dn_pos: dnPos,
                    dn_web: dnWeb,
                    min_price: minPrice,
                    max_price: maxPrice,
                    diff,
                    diff_pct: diffPct,
                    cogs: m.cogs
                };
            });

            return {
                data: matrix,
                total: matrix.length,
                grantedMarkets
            };
        },

        getPricingHistory: async function (filters = {}) {
            await simulateNetworkDelay(70);
            await this.ensurePricingLoaded();

            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) this._assertServiceAccess('PRICING', 'view');
            const enforced = currentAdmin ? this._enforceScope({}) : {};

            let history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]');

            if (enforced.marketId && enforced.marketId !== 'all') {
                history = history.filter(h => h.market_code === enforced.marketId || h.market_code === 'ALL');
            }

            if (filters.market && filters.market !== 'ALL') {
                history = history.filter(h => h.market_code === filters.market || h.market_code === 'ALL');
            }

            if (filters.fromDate) {
                const fromTs = new Date(filters.fromDate + 'T00:00:00').getTime();
                if (!Number.isNaN(fromTs)) {
                    history = history.filter(h => new Date(String(h.effective_from || '').replace(' ', 'T')).getTime() >= fromTs);
                }
            }
            if (filters.toDate) {
                const toTs = new Date(filters.toDate + 'T23:59:59').getTime();
                if (!Number.isNaN(toTs)) {
                    history = history.filter(h => new Date(String(h.effective_from || '').replace(' ', 'T')).getTime() <= toTs);
                }
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                history = history.filter(h =>
                    (h.sku_code || '').toLowerCase().includes(q) ||
                    (h.item_name || '').toLowerCase().includes(q) ||
                    (h.reason || '').toLowerCase().includes(q)
                );
            }

            const total = history.length;
            if (filters.page && filters.pageSize) {
                const page = Number(filters.page) || 1;
                const pageSize = Number(filters.pageSize) || 15;
                const totalPages = Math.ceil(total / pageSize) || 1;
                const start = (page - 1) * pageSize;
                return {
                    data: history.slice(start, start + pageSize),
                    allData: history,
                    total,
                    page,
                    pageSize,
                    totalPages
                };
            }

            return {
                data: history,
                total
            };
        },

        savePriceAdjustment: async function (payload) {
            await simulateNetworkDelay(150);
            await this.ensurePricingLoaded();

            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) {
                this._assertServiceAccess('PRICING', 'edit');
            }

            let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_MATRIX) || '[]');
            let history = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY) || '[]');

            const skuCode = payload.skuCode;
            const idx = items.findIndex(m => m.sku_code === skuCode || m.id === payload.itemId);

            if (idx === -1) throw new Error(`Không tìm thấy món với mã ${skuCode}.`);

            const targetItem = items[idx];
            const market = payload.market || 'ALL';
            const channel = payload.channel || 'ALL';
            const newPrice = Math.round(Number(payload.newPrice) || 0);

            if (!market || !channel) throw new Error('Vui lòng chọn đầy đủ thị trường và kênh bán áp dụng.');
            if (newPrice <= 0) throw new Error('Giá bán mới phải lớn hơn 0 VNĐ.');
            if (!payload.reason || String(payload.reason).trim().length < 3) {
                throw new Error('Vui lòng nhập lý do điều chỉnh giá rõ ràng.');
            }

            if (payload.effectiveFrom && payload.effectiveTo) {
                const fromT = new Date(payload.effectiveFrom).getTime();
                const toT = new Date(payload.effectiveTo).getTime();
                if (!Number.isNaN(fromT) && !Number.isNaN(toT) && toT <= fromT) {
                    throw new Error('Thời gian kết thúc hiệu lực phải sau thời gian bắt đầu.');
                }
            }

            const effectiveFromStr = payload.effectiveFrom
                ? String(payload.effectiveFrom).replace('T', ' ').substring(0, 19)
                : new Date().toISOString().replace('T', ' ').substring(0, 19);
            const effectiveTs = new Date(effectiveFromStr.replace(' ', 'T')).getTime();
            const isFutureSchedule = !Number.isNaN(effectiveTs) && effectiveTs > (Date.now() + 60000);

            // Kiểm tra trùng lịch hiệu lực
            const dup = history.find(h =>
                h.sku_code === targetItem.sku_code &&
                h.market_code === market &&
                h.channel_code === channel &&
                String(h.effective_from || '').substring(0, 16) === effectiveFromStr.substring(0, 16)
            );
            if (dup) {
                throw new Error('Đã tồn tại bản ghi điều chỉnh cùng SKU, phạm vi và thời gian bắt đầu hiệu lực.');
            }

            // Determine old price for comparison
            let oldPrice = targetItem.hcm_pos;
            if (market === 'HN') oldPrice = targetItem.hn_pos;
            else if (market === 'DN') oldPrice = targetItem.dn_pos;

            if (!isFutureSchedule) {
                // Apply price updates according to market & channel
                if (market === 'ALL') {
                    if (channel === 'ALL' || channel === 'POS') {
                        targetItem.hcm_pos = newPrice;
                        targetItem.hn_pos = newPrice;
                        targetItem.dn_pos = newPrice;
                    }
                    if (channel === 'ALL' || channel === 'WEB') {
                        targetItem.hcm_web = newPrice;
                        targetItem.hn_web = newPrice;
                        targetItem.dn_web = newPrice;
                    }
                } else if (market === 'HCM') {
                    if (channel === 'ALL' || channel === 'POS') targetItem.hcm_pos = newPrice;
                    if (channel === 'ALL' || channel === 'WEB') targetItem.hcm_web = newPrice;
                } else if (market === 'HN') {
                    if (channel === 'ALL' || channel === 'POS') targetItem.hn_pos = newPrice;
                    if (channel === 'ALL' || channel === 'WEB') targetItem.hn_web = newPrice;
                } else if (market === 'DN') {
                    if (channel === 'ALL' || channel === 'POS') targetItem.dn_pos = newPrice;
                    if (channel === 'ALL' || channel === 'WEB') targetItem.dn_web = newPrice;
                }

                // Recalculate margin % using actual tax rate
                const cogs = Number(targetItem.cogs || 0);
                const taxRate = targetItem.tax_rate != null ? Number(targetItem.tax_rate) : 0.08;
                const netRev = newPrice / (1 + taxRate);
                targetItem.margin_pct = (netRev > 0 && cogs > 0) ? Number((((netRev - cogs) / netRev) * 100).toFixed(1)) : null;

                localStorage.setItem(STORAGE_KEYS.PRICING_MATRIX, JSON.stringify(items));
            }

            const priceDiff = newPrice - oldPrice;
            const diffPct = oldPrice > 0 ? Number(((priceDiff / oldPrice) * 100).toFixed(1)) : 0;
            const histId = `HIST-${String(Date.now()).slice(-6)}`;
            const actorName = payload.createdBy || (currentAdmin ? `${currentAdmin.fullName} (${formatRoleName(currentAdmin.role)})` : 'Quản trị viên');

            const histRecord = {
                id: histId,
                sku_code: targetItem.sku_code,
                item_name: targetItem.item_name,
                size: targetItem.size || 'M',
                market_code: market,
                channel_code: channel,
                old_price: oldPrice,
                new_price: newPrice,
                price_diff: priceDiff,
                diff_pct: diffPct,
                effective_from: effectiveFromStr,
                effective_to: payload.effectiveTo ? String(payload.effectiveTo).replace('T', ' ').substring(0, 19) : null,
                created_by: actorName,
                reason: String(payload.reason).trim(),
                status: isFutureSchedule ? 'UPCOMING' : 'APPLIED'
            };

            history.unshift(histRecord);
            localStorage.setItem(STORAGE_KEYS.PRICING_HISTORY, JSON.stringify(history));

            return {
                success: true,
                scheduled: isFutureSchedule,
                item: targetItem,
                history: histRecord
            };
        },

        syncPricingToPos: async function () {
            await simulateNetworkDelay(250);
            return {
                success: true,
                synced_at: new Date().toISOString(),
                branches_count: 6,
                pos_terminals_count: 14,
                message: 'Đồng bộ giá bán thành công tới toàn bộ 14 máy POS tại 6 chi nhánh Rêve (TP.HCM, Hà Nội, Đà Nẵng).'
            };
        },

        exportPricingExcel: async function (options = {}) {
            await simulateNetworkDelay(150);
            const currentAdmin = this.getCurrentAdmin();
            if (currentAdmin) {
                this._assertServiceAccess('PRICING', 'export');
            }

            const filters = options.filters || {};
            const { data: currentItems } = await this.getPricingItems({
                scope: filters.scope || 'ALL',
                channel: filters.channel || 'ALL',
                category: filters.category || 'ALL',
                itemType: filters.itemType || 'ALL',
                search: filters.search || '',
                page: 1,
                pageSize: 500
            });
            const compRes = await this.getPricingComparison({
                category: filters.compareCategory || 'ALL',
                search: filters.compareSearch || ''
            });
            const comparisonItems = compRes.data || [];
            const { data: historyItems } = await this.getPricingHistory({
                market: filters.historyMarket || 'ALL',
                search: filters.historySearch || '',
                fromDate: filters.historyFromDate || '',
                toDate: filters.historyToDate || ''
            });

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const adminName = currentAdmin ? (currentAdmin.fullName || currentAdmin.username) : 'Quản trị viên';
            const adminRole = currentAdmin ? formatRoleName(currentAdmin.role || currentAdmin.roleName) : 'Quản trị viên';
            const now = new Date();
            const exportTime = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', hour12: false
            }).format(now).replace(',', '');

            const scopeText = filters.scope && filters.scope !== 'ALL' ? filters.scope : 'Cơ sở / Toàn hệ thống';
            const chText = filters.channel && filters.channel !== 'ALL' ? filters.channel : 'Tất cả kênh';
            const metaLine = `Phạm vi: ${scopeText} | Kênh: ${chText} | Người xuất: ${adminName} (${adminRole}) | Ngày xuất: ${exportTime}`;

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea';
            workbook.created = now;

            const fmtDateVN = (val) => {
                if (!val) return '-';
                const d = new Date(String(val).replace(' ', 'T'));
                if (Number.isNaN(d.getTime())) return String(val);
                const pad2 = n => String(n).padStart(2, '0');
                return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
            };

            // SHEET 1: GIÁ HIỆN HÀNH
            const sh1 = this._initReveExcelSheet(
                workbook,
                'Giá hiện hành',
                'BẢNG GIÁ NIÊM YẾT HIỆN HÀNH',
                metaLine,
                ['STT', 'Mã SKU', 'Tên sản phẩm / Món', 'Quy cách', 'Phân loại', 'Phạm vi áp dụng', 'Giá bán (đ)', 'Giá vốn (đ)', 'Biên lợi nhuận (%)', 'Hiệu lực']
            );
            currentItems.forEach((m, idx) => {
                const r = sh1.addRow([
                    idx + 1,
                    String(m.sku_code || ''),
                    m.item_name,
                    m.size || '-',
                    m.category,
                    m.display_scope,
                    Number(m.display_price) || 0,
                    m.display_cogs > 0 ? Number(m.display_cogs) : null,
                    m.margin_pct != null ? Number(m.margin_pct) / 100 : null,
                    m.status === 'UPCOMING' ? 'Sắp áp dụng' : 'Đang áp dụng'
                ]);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).numFmt = '@';
                    r.getCell(3).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                    r.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(7).numFmt = '#,##0 "đ"';
                    r.getCell(7).alignment = { horizontal: 'right', vertical: 'middle' };
                    r.getCell(8).numFmt = '#,##0 "đ"';
                    r.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
                    r.getCell(9).numFmt = '0.0%';
                    r.getCell(9).alignment = { horizontal: 'right', vertical: 'middle' };
                    r.getCell(10).alignment = { horizontal: 'center', vertical: 'middle' };
                }
            });
            this._finalizeReveExcelSheet(sh1, { minWidths: { 1: 6, 2: 16, 3: 28, 4: 10, 5: 16, 6: 26, 7: 15, 8: 15, 9: 18, 10: 15 } });

            // SHEET 2: MA TRẬN SO SÁNH GIÁ
            const sh2 = this._initReveExcelSheet(
                workbook,
                'So sánh giá',
                'MA TRẬN SO SÁNH GIÁ THEO THỊ TRƯỜNG & KÊNH BÁN',
                metaLine,
                ['STT', 'Mã SKU', 'Tên sản phẩm / Món', 'Quy cách', 'TP.HCM (Tại cửa hàng)', 'TP.HCM (Trực tuyến)', 'Hà Nội (Tại cửa hàng)', 'Hà Nội (Trực tuyến)', 'Đà Nẵng (Tại cửa hàng)', 'Đà Nẵng (Trực tuyến)', 'Giá thấp nhất', 'Giá cao nhất', 'Chênh lệch']
            );
            comparisonItems.forEach((m, idx) => {
                const diffDisplay = m.diff == null ? 'Chưa đủ dữ liệu' : (m.diff === 0 ? 'Đồng giá' : `+${m.diff.toLocaleString('vi-VN')} đ (${m.diff_pct}%)`);
                const r = sh2.addRow([
                    idx + 1,
                    String(m.sku_code || ''),
                    m.item_name,
                    m.size || '-',
                    m.hcm_pos, m.hcm_web, m.hn_pos, m.hn_web, m.dn_pos, m.dn_web,
                    m.min_price, m.max_price, diffDisplay
                ]);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(2).numFmt = '@';
                    r.getCell(3).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                    r.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
                    for (let c = 5; c <= 12; c++) {
                        r.getCell(c).numFmt = '#,##0 "đ"';
                        r.getCell(c).alignment = { horizontal: 'right', vertical: 'middle' };
                    }
                    r.getCell(13).alignment = { horizontal: 'center', vertical: 'middle' };
                }
            });
            this._finalizeReveExcelSheet(sh2, { minWidths: { 1: 6, 2: 16, 3: 28, 4: 10, 13: 22 } });

            // SHEET 3: LỊCH SỬ ĐIỀU CHỈNH GIÁ
            const sh3 = this._initReveExcelSheet(
                workbook,
                'Lịch sử điều chỉnh',
                'NHẬT KÝ LỊCH SỬ ĐIỀU CHỈNH GIÁ BÁN',
                metaLine,
                ['STT', 'Mã nhật ký', 'Mã SKU', 'Tên sản phẩm / Món', 'Quy cách', 'Phạm vi áp dụng', 'Giá trước (đ)', 'Giá sau (đ)', 'Mức thay đổi (đ)', 'Thời gian hiệu lực', 'Người thực hiện', 'Lý do điều chỉnh', 'Trạng thái']
            );
            historyItems.forEach((h, idx) => {
                const scopeLabel = `${h.market_code === 'ALL' ? 'Toàn hệ thống' : h.market_code} / ${h.channel_code === 'ALL' ? 'Tất cả kênh' : h.channel_code}`;
                const r = sh3.addRow([
                    idx + 1,
                    h.id,
                    String(h.sku_code || ''),
                    h.item_name,
                    h.size || '-',
                    scopeLabel,
                    Number(h.old_price) || 0,
                    Number(h.new_price) || 0,
                    Number(h.price_diff) || 0,
                    fmtDateVN(h.effective_from),
                    h.created_by,
                    h.reason,
                    h.status === 'UPCOMING' ? 'Sắp áp dụng' : 'Đã áp dụng'
                ]);
                if (r && typeof r.getCell === 'function') {
                    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                    r.getCell(3).numFmt = '@';
                    r.getCell(4).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                    r.getCell(7).numFmt = '#,##0 "đ"';
                    r.getCell(8).numFmt = '#,##0 "đ"';
                    r.getCell(9).numFmt = '+#,##0 "đ";-#,##0 "đ";0 "đ"';
                    r.getCell(12).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                    r.getCell(13).alignment = { horizontal: 'center', vertical: 'middle' };
                }
            });
            this._finalizeReveExcelSheet(sh3, { minWidths: { 1: 6, 2: 14, 3: 16, 4: 26, 12: 36 } });

            let sheetCount = 3;
            if (options.includeBooks) {
                const books = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRICING_BOOKS) || '[]');
                const sh4 = this._initReveExcelSheet(
                    workbook,
                    'Danh mục bảng giá',
                    'DANH MỤC BẢNG GIÁ & ĐỘ ƯU TIÊN',
                    metaLine,
                    ['STT', 'Mã bảng giá', 'Tên bảng giá', 'Phạm vi', 'Thị trường', 'Độ ưu tiên', 'Thuế VAT', 'Hiệu lực từ', 'Trạng thái']
                );
                books.forEach((b, idx) => {
                    sh4.addRow([
                        idx + 1,
                        b.code,
                        b.name,
                        b.scope_type === 'GLOBAL_BASE' ? 'Toàn hệ thống' : 'Thị trường',
                        b.market_code || 'ALL',
                        Number(b.priority) || 100,
                        `${Math.round((Number(b.default_tax_rate || 0.08)) * 100)}% (${b.is_tax_inclusive ? 'Đã gồm' : 'Chưa gồm'})`,
                        fmtDateVN(b.effective_from),
                        b.is_active ? 'Đang áp dụng' : 'Ngừng áp dụng'
                    ]);
                });
                this._finalizeReveExcelSheet(sh4, { minWidths: { 1: 6, 2: 16, 3: 32 } });
                sheetCount = 4;
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const pad = n => String(n).padStart(2, '0');
            const vnDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
            const fileName = `REVE_BangGia_${vnDate.getFullYear()}${pad(vnDate.getMonth() + 1)}${pad(vnDate.getDate())}_${pad(vnDate.getHours())}${pad(vnDate.getMinutes())}.xlsx`;

            if (typeof document !== 'undefined' && document && document.createElement && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL && URL.createObjectURL) {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }

            return { success: true, fileName, sheetCount, buffer };
        },

        exportComparisonPricingExcel: async function (options = {}) {
            return this.exportPricingExcel(options);
        },

        exportHistoryPricingExcel: async function (options = {}) {
            return this.exportPricingExcel(options);
        },

        // PHÂN HỆ CHI PHÍ & LỢI NHUẬN (P&L) (FE-05N)
        // ========================================================

        ensureCostsLoaded: async function () {
            const storedMaster = localStorage.getItem(STORAGE_KEYS.COSTS_MASTER);
            const storedExpenses = localStorage.getItem(STORAGE_KEYS.OPERATING_EXPENSES);

            if (storedMaster && storedExpenses) {
                try {
                    const parsed = JSON.parse(storedMaster);
                    if (parsed && parsed.pnl_reports && parsed.product_margins && parsed.branch_productivity) {
                        return {
                            ...parsed,
                            operating_expenses: JSON.parse(storedExpenses)
                        };
                    }
                } catch (e) {
                    console.warn('[FE-05N] Invalid localStorage costs cache, refreshing from JSON master...', e);
                }
            }

            try {
                const res = await fetch('/admin/data/costs_master.json?v=' + Date.now());
                if (!res.ok) throw new Error('Không thể tải file /admin/data/costs_master.json: ' + res.status);
                const data = await res.json();

                localStorage.setItem(STORAGE_KEYS.COSTS_MASTER, JSON.stringify({
                    generated_at: data.generated_at,
                    currency: data.currency,
                    description: data.description,
                    categories: data.categories || [],
                    branches: data.branches || [],
                    pnl_reports: data.pnl_reports || {},
                    product_margins: data.product_margins || [],
                    branch_productivity: data.branch_productivity || [],
                    monthly_trends: data.monthly_trends || [],
                    period_variations: data.period_variations || {},
                    break_even: data.break_even || {}
                }));

                localStorage.setItem(STORAGE_KEYS.OPERATING_EXPENSES, JSON.stringify(data.operating_expenses || []));

                return data;
            } catch (err) {
                console.error('[FE-05N] Error loading costs master:', err);
                return {
                    categories: [],
                    branches: [],
                    pnl_reports: {},
                    operating_expenses: [],
                    product_margins: [],
                    branch_productivity: [],
                    monthly_trends: [],
                    period_variations: {},
                    break_even: {}
                };
            }
        },

        getProductMargins: async function (filters = {}) {
            this._assertServiceAccess('FINANCE_BI', 'view');
            await simulateNetworkDelay(80);
            const master = await this.ensureCostsLoaded();
            let rawItems = master.product_margins || [];

            // Khi giao diện yêu cầu danh mục chính thức, ưu tiên dữ liệu 72 SKU từ bi_reports_master.json
            if (filters.useOfficialCatalog) {
                try {
                    const bi = await this.ensureBiReportsLoaded();
                    if (Array.isArray(bi.sku_performance_nov) && bi.sku_performance_nov.length > 0) {
                        rawItems = bi.sku_performance_nov.map(s => ({
                            sku: s.sku_code,
                            product_name: s.product_name,
                            name: s.product_name,
                            size: s.size_code || '—',
                            category: s.category,
                            units_sold: Number(s.qty || 0),
                            unit_price: s.qty > 0 ? Math.round((s.gross_sales || 0) / s.qty) : 0,
                            unit_cogs: s.qty > 0 ? Math.round((s.cogs || 0) / s.qty) : 0,
                            net_revenue: Number(s.gross_sales || 0),
                            total_cogs: Number(s.cogs || 0),
                            gross_profit: Number(s.gross_profit || 0),
                            gross_margin_pct: Number(s.margin_pct || 0),
                            cogs_ratio_pct: s.gross_sales > 0 ? Number(((s.cogs / s.gross_sales) * 100).toFixed(1)) : 0,
                            is_official_sku: true
                        }));
                    }
                } catch {}
            }

            // Chuẩn hóa thuộc tính sản phẩm
            let items = rawItems.map(p => {
                const pName = p.product_name || p.name || 'Sản phẩm';
                const pMargin = p.gross_margin_pct != null ? p.gross_margin_pct : (p.net_revenue > 0 ? Number((((p.gross_profit || 0) / p.net_revenue) * 100).toFixed(1)) : 0);
                let pGrade = p.margin_grade;
                if (!pGrade) {
                    if (pMargin >= 70) pGrade = 'HIGH';
                    else if (pMargin >= 62) pGrade = 'STANDARD';
                    else pGrade = 'CONTROL';
                }
                return {
                    ...p,
                    name: pName,
                    product_name: pName,
                    gross_margin_pct: pMargin,
                    margin_grade: pGrade
                };
            });

            if (filters.category && filters.category !== 'ALL') {
                items = items.filter(p => p.category === filters.category);
            }

            if (filters.marginGrade && filters.marginGrade !== 'ALL') {
                items = items.filter(p => p.margin_grade === filters.marginGrade);
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.trim().toLowerCase();
                items = items.filter(p =>
                    (p.sku && p.sku.toLowerCase().includes(q)) ||
                    (p.product_name && p.product_name.toLowerCase().includes(q)) ||
                    (p.category && p.category.toLowerCase().includes(q))
                );
            }

            const total = items.length;
            const totalRevenue = items.reduce((sum, p) => sum + (p.net_revenue || 0), 0);
            const totalCogs = items.reduce((sum, p) => sum + (p.total_cogs || 0), 0);
            const totalGrossProfit = items.reduce((sum, p) => sum + (p.gross_profit || 0), 0);
            const overallGrossMargin = totalRevenue > 0 ? Number(((totalGrossProfit / totalRevenue) * 100).toFixed(1)) : 0;

            return {
                data: items,
                total,
                totalRevenue,
                totalCogs,
                totalGrossProfit,
                overallGrossMargin
            };
        },

        getBranchProductivity: async function () {
            await simulateNetworkDelay(60);
            const master = await this.ensureCostsLoaded();
            const rawList = master.branch_productivity || [];
            const bData = (master.pnl_reports && master.pnl_reports['this_month'] && master.pnl_reports['this_month'].branches) || {};

            return rawList.map(b => {
                const liveBranch = bData[b.branch_code];
                let rentPct = b.rent_to_rev_pct;
                let laborPct = b.labor_to_rev_pct;
                let netRev = b.net_revenue;

                if (liveBranch && liveBranch.net_revenue > 0) {
                    netRev = liveBranch.net_revenue;
                    const rentVal = liveBranch.opex_by_category ? (liveBranch.opex_by_category['RENT'] || 0) : b.monthly_rent;
                    const laborVal = liveBranch.opex_by_category ? (liveBranch.opex_by_category['LABOR'] || 0) : b.labor_cost;
                    rentPct = Number(((rentVal / netRev) * 100).toFixed(1));
                    laborPct = Number(((laborVal / netRev) * 100).toFixed(1));
                }

                return {
                    ...b,
                    net_revenue: netRev,
                    rent_to_rev_pct: rentPct,
                    rent_ratio_pct: rentPct,
                    labor_to_rev_pct: laborPct,
                    labor_ratio_pct: laborPct
                };
            });
        },

        getFinancialTrends: async function () {
            await simulateNetworkDelay(60);
            const master = await this.ensureCostsLoaded();
            const rawTrends = master.monthly_trends || [];
            return rawTrends.map(t => {
                const label = t.month || t.label || 'Tháng';
                const profitVal = t.profit != null ? t.profit : (t.profit_after_opex != null ? t.profit_after_opex : 0);
                return {
                    ...t,
                    month: label,
                    label: label,
                    profit: profitVal,
                    profit_after_opex: profitVal
                };
            });
        },

        getPeriodVariations: async function () {
            await simulateNetworkDelay(60);
            const master = await this.ensureCostsLoaded();
            return master.period_variations || {};
        },

        getPnlReport: async function (branchCode = 'ALL', periodKey = 'this_month') {
            this._assertServiceAccess('FINANCE_BI', 'view');
            await simulateNetworkDelay(120);
            const master = await this.ensureCostsLoaded();
            const pnlReports = master.pnl_reports || {};
            const periodData = pnlReports[periodKey] || pnlReports['this_month'] || {};

            // Áp dụng ràng buộc phạm vi theo vai trò
            const constraint = this.getUserScopeConstraint ? this.getUserScopeConstraint() : { scopeType: 'ALL' };
            if (constraint.scopeType === 'BRANCH' && constraint.branchCode) {
                branchCode = constraint.branchCode;
            } else if (constraint.scopeType === 'MARKET' && constraint.marketId) {
                if (branchCode === 'ALL' || branchCode === 'HQ' || (!String(branchCode).startsWith(constraint.marketId) && branchCode !== `MARKET:${constraint.marketId}`)) {
                    branchCode = `MARKET:${constraint.marketId}`;
                }
            }

            // Đối soát hoàn tiền & VAT tách thuế từ bi_reports_master.json (cùng định nghĩa FE-05G.3)
            let biRef = null;
            try {
                const bi = await this.ensureBiReportsLoaded();
                const biPeriodMap = { this_month: 'month', last_month: 'last_month', this_quarter: 'quarter', this_year: 'year', all_time: 'all' };
                const biKey = biPeriodMap[periodKey] || 'month';
                const biRows = (bi.period_branch_stats && bi.period_branch_stats[biKey]?.by_branch) || [];
                const matchedBi = branchCode === 'ALL'
                    ? biRows
                    : (String(branchCode).startsWith('MARKET:')
                        ? biRows.filter(r => r.market_code === String(branchCode).split(':')[1])
                        : biRows.filter(r => r.branch_code === branchCode));
                if (matchedBi.length > 0) {
                    biRef = matchedBi.reduce((acc, r) => {
                        acc.refunded_amount += Number(r.refunded_amount || 0);
                        acc.gross_sales += Number(r.gross_sales || 0);
                        acc.discount_amount += Number(r.discount_amount || 0);
                        acc.net_revenue += Number(r.net_revenue || 0);
                        return acc;
                    }, { refunded_amount: 0, gross_sales: 0, discount_amount: 0, net_revenue: 0 });
                }
            } catch {}

            let report = null;
            if (branchCode === 'ALL') {
                const cons = periodData.consolidated || {};
                report = {
                    ...cons,
                    branch_code: 'ALL',
                    scope_name: 'Toàn chuỗi Rêve Café & Tea (Hợp nhất)',
                    period_key: periodKey,
                    period_label: periodData.period_label || 'Tháng 11/2026',
                    start_date: periodData.start_date,
                    end_date: periodData.end_date,
                    is_consolidated: true,
                    health_status: 'Đạt mục tiêu lợi nhuận',
                    health_badge: 'success'
                };
            } else if (String(branchCode).startsWith('MARKET:')) {
                const mCode = String(branchCode).split(':')[1];
                const mNames = { HCM: 'TP. Hồ Chí Minh', HN: 'Hà Nội', DN: 'Đà Nẵng' };
                const marketBranches = Object.values(periodData.branches || {}).filter(b => String(b.branch_code || '').startsWith(mCode));
                const agg = marketBranches.reduce((acc, b) => {
                    acc.gross_sales += Number(b.gross_sales || 0);
                    acc.discount_amount += Number(b.discount_amount || 0);
                    acc.net_revenue += Number(b.net_revenue || 0);
                    acc.completed_orders += Number(b.completed_orders || 0);
                    acc.cogs += Number(b.cogs || 0);
                    acc.gross_profit += Number(b.gross_profit || 0);
                    acc.total_opex += Number(b.total_opex || 0);
                    acc.profit_after_opex += Number(b.profit_after_opex || 0);
                    Object.keys(b.opex_by_category || {}).forEach(k => {
                        acc.opex_by_category[k] = (acc.opex_by_category[k] || 0) + Number(b.opex_by_category[k] || 0);
                    });
                    return acc;
                }, { gross_sales: 0, discount_amount: 0, net_revenue: 0, completed_orders: 0, cogs: 0, gross_profit: 0, total_opex: 0, profit_after_opex: 0, opex_by_category: {} });
                const gmPct = agg.net_revenue > 0 ? Number(((agg.gross_profit / agg.net_revenue) * 100).toFixed(1)) : 0;
                const opexPct = agg.net_revenue > 0 ? Number(((agg.total_opex / agg.net_revenue) * 100).toFixed(1)) : 0;
                const opMarginPct = agg.net_revenue > 0 ? Number(((agg.profit_after_opex / agg.net_revenue) * 100).toFixed(1)) : 0;
                report = {
                    ...agg,
                    branch_code: branchCode,
                    market_code: mCode,
                    scope_name: `Thị trường ${mNames[mCode] || mCode} (${marketBranches.length} chi nhánh)`,
                    period_key: periodKey,
                    period_label: periodData.period_label || 'Tháng 11/2026',
                    start_date: periodData.start_date,
                    end_date: periodData.end_date,
                    aov: agg.completed_orders > 0 ? Math.round(agg.net_revenue / agg.completed_orders) : 0,
                    gross_margin_pct: gmPct,
                    opex_ratio_pct: opexPct,
                    operating_margin_pct: opMarginPct,
                    health_status: opMarginPct >= 15 ? 'Đạt mục tiêu lợi nhuận' : (agg.profit_after_opex < 0 ? 'Cần kiểm soát chi phí' : 'Theo dõi biên lợi nhuận'),
                    health_badge: agg.profit_after_opex < 0 ? 'danger' : (opMarginPct >= 15 ? 'success' : 'warning')
                };
            } else if (branchCode === 'HQ') {
                report = {
                    branch_code: 'HQ',
                    scope_name: 'Hội sở Rêve (Chi phí quản lý chung)',
                    period_key: periodKey,
                    period_label: periodData.period_label || 'Tháng 11/2026',
                    start_date: periodData.start_date,
                    end_date: periodData.end_date,
                    gross_sales: 0,
                    discount_amount: 0,
                    net_revenue: 0,
                    completed_orders: 0,
                    aov: 0,
                    cogs: 0,
                    cogs_breakdown: { tea_coffee: 0, milk_dairy: 0, syrup_flavor: 0, toppings: 0, packaging: 0 },
                    gross_profit: 0,
                    gross_margin_pct: 0,
                    total_opex: periodData.hq_opex || 0,
                    opex_by_category: periodData.hq_expenses_by_cat || {},
                    opex_ratio_pct: 0,
                    profit_after_opex: -(periodData.hq_opex || 0),
                    operating_margin_pct: 0,
                    health_status: 'Chi phí chung hội sở',
                    health_badge: 'info'
                };
            } else {
                const bData = (periodData.branches && periodData.branches[branchCode]) ? periodData.branches[branchCode] : null;
                if (bData) {
                    report = {
                        ...bData,
                        period_key: periodKey,
                        period_label: periodData.period_label || 'Tháng 11/2026',
                        start_date: periodData.start_date,
                        end_date: periodData.end_date,
                        scope_name: `${bData.branch_code} — ${bData.branch_name}`,
                        health_status: bData.health_status === 'ĐẠT ĐỊNH BIÊN' ? 'Đạt mục tiêu lợi nhuận' : (bData.health_status || 'Theo dõi')
                    };
                } else {
                    report = {
                        branch_code: branchCode,
                        scope_name: `Chi nhánh ${branchCode}`,
                        period_key: periodKey,
                        period_label: periodData.period_label || 'Tháng 11/2026',
                        gross_sales: 0,
                        discount_amount: 0,
                        net_revenue: 0,
                        completed_orders: 0,
                        aov: 0,
                        cogs: 0,
                        cogs_breakdown: { tea_coffee: 0, milk_dairy: 0, syrup_flavor: 0, toppings: 0, packaging: 0 },
                        gross_profit: 0,
                        gross_margin_pct: 0,
                        total_opex: 0,
                        opex_by_category: {},
                        opex_ratio_pct: 0,
                        profit_after_opex: 0,
                        operating_margin_pct: 0,
                        health_status: 'Chưa có dữ liệu',
                        health_badge: 'neutral'
                    };
                }
            }

            // Đối soát Hoàn tiền & VAT tách thuế để Doanh thu gộp - Giảm giá - Hoàn tiền - VAT = Doanh thu thuần
            const refundedAmount = biRef ? Number(biRef.refunded_amount || 0) : 0;
            const grossMinusDiscRefund = Number(report.gross_sales || 0) - Number(report.discount_amount || 0) - refundedAmount;
            const vatAndTaxAdj = Math.max(0, grossMinusDiscRefund - Number(report.net_revenue || 0));
            report.refunded_amount = refundedAmount;
            report.vat_and_tax_adj = vatAndTaxAdj;
            report.anchor_date = master.generated_at ? String(master.generated_at).slice(0, 10) : '2026-11-30';

            // Tính điểm hòa vốn thống nhất (không hardcode 1.2 tỷ khác với Tổng quan)
            const avgOrderVal = Number(report.aov || 0);
            const grossMarginRatio = report.net_revenue > 0 ? (report.gross_profit / report.net_revenue) : 0;
            const fixedCostEstimate = Math.round((report.total_opex || 0) * 0.85);
            const breakEvenRevenue = (grossMarginRatio > 0 && report.net_revenue > 0) ? Math.round(fixedCostEstimate / grossMarginRatio) : null;
            const breakEvenOrders = (breakEvenRevenue !== null && avgOrderVal > 0) ? Math.ceil(breakEvenRevenue / avgOrderVal) : null;
            const safetyMarginPct = (breakEvenRevenue !== null && report.net_revenue > 0) ? Number((((report.net_revenue - breakEvenRevenue) / report.net_revenue) * 100).toFixed(1)) : null;

            report.break_even = {
                avg_cup_price: avgOrderVal,
                fixed_cost_estimate: fixedCostEstimate,
                break_even_revenue: breakEvenRevenue,
                break_even_cups: breakEvenOrders,
                safety_margin_pct: safetyMarginPct
            };

            return report;
        },

        getBranchBenchmark: async function (periodKey = 'this_month') {
            await simulateNetworkDelay(120);
            const master = await this.ensureCostsLoaded();
            const pnlReports = master.pnl_reports || {};
            const periodData = pnlReports[periodKey] || pnlReports['this_month'] || {};

            const branchesList = Object.values(periodData.branches || {});
            // Sort by profit_after_opex descending
            branchesList.sort((a, b) => b.profit_after_opex - a.profit_after_opex);

            // Group by Market
            const marketSummaries = {
                HCM: { name: 'TP. Hồ Chí Minh', stores: [], net_rev: 0, profit: 0, opex: 0 },
                HN: { name: 'Hà Nội', stores: [], net_rev: 0, profit: 0, opex: 0 },
                DN: { name: 'Đà Nẵng', stores: [], net_rev: 0, profit: 0, opex: 0 }
            };

            branchesList.forEach(b => {
                if (b.branch_code.startsWith('HCM')) {
                    marketSummaries.HCM.stores.push(b);
                    marketSummaries.HCM.net_rev += b.net_revenue;
                    marketSummaries.HCM.profit += b.profit_after_opex;
                    marketSummaries.HCM.opex += b.total_opex;
                } else if (b.branch_code.startsWith('HN')) {
                    marketSummaries.HN.stores.push(b);
                    marketSummaries.HN.net_rev += b.net_revenue;
                    marketSummaries.HN.profit += b.profit_after_opex;
                    marketSummaries.HN.opex += b.total_opex;
                } else if (b.branch_code.startsWith('DN')) {
                    marketSummaries.DN.stores.push(b);
                    marketSummaries.DN.net_rev += b.net_revenue;
                    marketSummaries.DN.profit += b.profit_after_opex;
                    marketSummaries.DN.opex += b.total_opex;
                }
            });

            return {
                branches: branchesList,
                consolidated: periodData.consolidated || {},
                hq_opex: periodData.hq_opex || 0,
                market_summaries: marketSummaries
            };
        },

        getOperatingExpenses: async function (filters = {}) {
            this._assertServiceAccess('FINANCE_BI', 'view');
            await simulateNetworkDelay(120);
            await this.ensureCostsLoaded();

            let expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.OPERATING_EXPENSES) || '[]');

            // Áp dụng phạm vi người dùng
            const constraint = this.getUserScopeConstraint ? this.getUserScopeConstraint() : { scopeType: 'ALL' };
            let effBranch = filters.branchCode || 'ALL';
            if (constraint.scopeType === 'BRANCH' && constraint.branchCode) {
                effBranch = constraint.branchCode;
            } else if (constraint.scopeType === 'MARKET' && constraint.marketId && effBranch === 'ALL') {
                effBranch = `MARKET:${constraint.marketId}`;
            }

            // Filter branch / market
            if (effBranch && effBranch !== 'ALL') {
                if (effBranch === 'HQ') {
                    expenses = expenses.filter(e => !e.branch_id || e.branch_code === 'HQ');
                } else if (String(effBranch).startsWith('MARKET:')) {
                    const mCode = String(effBranch).split(':')[1];
                    expenses = expenses.filter(e => String(e.branch_code || '').startsWith(mCode));
                } else {
                    expenses = expenses.filter(e => e.branch_code === effBranch);
                }
            }

            // Filter period
            if (filters.periodKey) {
                const now = new Date();
                let startMonth = '2026-11-01';
                let endMonth = '2026-11-30';

                if (filters.periodKey === 'last_month') {
                    startMonth = '2026-10-01';
                    endMonth = '2026-10-31';
                } else if (filters.periodKey === 'this_quarter') {
                    startMonth = '2026-10-01';
                    endMonth = '2026-11-30';
                } else if (filters.periodKey === 'this_year') {
                    startMonth = '2026-01-01';
                    endMonth = '2026-11-30';
                } else if (filters.periodKey === 'all_time') {
                    startMonth = '2024-12-01';
                    endMonth = '2026-11-30';
                }

                expenses = expenses.filter(e => {
                    const m = e.expense_month || e.incurred_date;
                    return m >= startMonth && m <= endMonth;
                });
            }

            // Filter category
            if (filters.categoryCode && filters.categoryCode !== 'ALL') {
                expenses = expenses.filter(e => e.category_code === filters.categoryCode);
            }

            // Filter nature
            if (filters.costNature && filters.costNature !== 'ALL') {
                expenses = expenses.filter(e => e.cost_nature === filters.costNature);
            }

            // Search query
            if (filters.search && filters.search.trim()) {
                const q = filters.search.trim().toLowerCase();
                expenses = expenses.filter(e =>
                    (e.expense_code && e.expense_code.toLowerCase().includes(q)) ||
                    (e.description && e.description.toLowerCase().includes(q)) ||
                    (e.branch_name && e.branch_name.toLowerCase().includes(q)) ||
                    (e.category_name && e.category_name.toLowerCase().includes(q))
                );
            }

            const total = expenses.length;
            const totalAmount = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

            // Pagination
            const page = parseInt(filters.page, 10) || 1;
            const pageSize = parseInt(filters.pageSize, 10) || 15;
            const totalPages = Math.ceil(total / pageSize) || 1;
            const startIndex = (page - 1) * pageSize;
            const pagedExpenses = expenses.slice(startIndex, startIndex + pageSize);

            return {
                data: pagedExpenses,
                total,
                totalAmount,
                page,
                pageSize,
                totalPages
            };
        },

        getExpenseById: async function (id) {
            this._assertServiceAccess('FINANCE_BI', 'view');
            await this.ensureCostsLoaded();
            const expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.OPERATING_EXPENSES) || '[]');
            const found = expenses.find(e => String(e.id) === String(id) || e.expense_code === String(id)) || null;
            if (!found) return null;
            const constraint = this.getUserScopeConstraint ? this.getUserScopeConstraint() : { scopeType: 'ALL' };
            if (constraint.scopeType === 'BRANCH' && constraint.branchCode && found.branch_code !== constraint.branchCode) {
                throw new Error('403 Forbidden: Không có quyền xem phiếu chi phí của chi nhánh khác.');
            }
            if (constraint.scopeType === 'MARKET' && constraint.marketId && !String(found.branch_code || '').startsWith(constraint.marketId)) {
                throw new Error('403 Forbidden: Không có quyền xem phiếu chi phí ngoài thị trường được phân công.');
            }
            return found;
        },

        addOperatingExpense: async function (formData) {
            this._assertServiceAccess('FINANCE_BI', 'create');
            await simulateNetworkDelay(200);
            await this.ensureCostsLoaded();

            const amount = Math.round(Number(formData.amount) || 0);
            if (!Number.isFinite(amount) || amount <= 0) {
                throw new Error('Số tiền chi phí phải lớn hơn 0.');
            }
            const branchCode = String(formData.branchCode || '').trim();
            if (!branchCode) {
                throw new Error('Vui lòng chọn đơn vị ghi nhận chi phí.');
            }
            const constraint = this.getUserScopeConstraint ? this.getUserScopeConstraint() : { scopeType: 'ALL' };
            if (constraint.scopeType === 'BRANCH' && constraint.branchCode && branchCode !== constraint.branchCode) {
                throw new Error('403 Forbidden: Chỉ được phép ghi nhận chi phí cho chi nhánh được phân công.');
            }

            let expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.OPERATING_EXPENSES) || '[]');
            const invoiceNo = String(formData.invoiceNumber || '').trim();
            if (invoiceNo && expenses.some(e => e.invoice_number && String(e.invoice_number).trim().toLowerCase() === invoiceNo.toLowerCase())) {
                throw new Error(`Số hóa đơn / chứng từ "${invoiceNo}" đã tồn tại trong sổ chi phí.`);
            }

            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const yyyymm = `${year}${month}`;
            const randSuffix = Math.floor(1000 + Math.random() * 9000);

            const catCode = formData.categoryCode || 'UTILITIES';
            const expenseCode = `EXP-${yyyymm}-${branchCode}-${catCode}-${randSuffix}`;

            const branchMap = {
                'HCM-01': 'Rêve Võ Văn Ngân',
                'HCM-02': 'Rêve Lê Thánh Tôn',
                'HCM-03': 'Rêve Phan Văn Trị',
                'HN-01': 'Rêve Xuân Thủy',
                'HN-02': 'Rêve Tràng Tiền',
                'DN-01': 'Rêve Bạch Đằng',
                'HQ': 'Hội sở Rêve'
            };

            const catMap = {
                'RENT': 'Chi phí thuê mặt bằng',
                'LABOR': 'Chi phí nhân sự & lương thưởng',
                'UTILITIES': 'Điện, nước, viễn thông',
                'MAINTENANCE': 'Bảo trì máy móc & cơ sở vật chất',
                'DEPRECIATION': 'Chi phí khấu hao thiết bị & nội thất',
                'MARKETING': 'Chi phí tiếp thị & quảng cáo',
                'ADMIN': 'Chi phí quản lý & phần mềm'
            };

            const isHQ = branchCode === 'HQ';
            const costNature = isHQ ? 'OPERATING_OVERHEAD' : 'DIRECT_STORE';
            const currentAdmin = typeof this.getCurrentAdmin === 'function' ? this.getCurrentAdmin() : null;

            const newExpense = {
                id: Date.now(),
                expense_code: expenseCode,
                category_id: 1,
                category_code: catCode,
                category_name: catMap[catCode] || 'Chi phí hoạt động',
                expense_group: catCode,
                cost_nature: costNature,
                market_id: branchCode.startsWith('HCM') ? 1 : (branchCode.startsWith('HN') ? 2 : (branchCode.startsWith('DN') ? 3 : null)),
                market_name: branchCode.startsWith('HCM') ? 'TP. Hồ Chí Minh' : (branchCode.startsWith('HN') ? 'Hà Nội' : (branchCode.startsWith('DN') ? 'Đà Nẵng' : 'Hội sở')),
                branch_id: isHQ ? null : 1,
                branch_code: branchCode,
                branch_name: branchMap[branchCode] || branchCode,
                expense_month: formData.incurredDate ? `${String(formData.incurredDate).slice(0, 7)}-01` : `${year}-${month}-01`,
                incurred_date: formData.incurredDate || `${year}-${month}-${String(now.getDate()).padStart(2, '0')}`,
                amount,
                description: String(formData.description || '').trim() || 'Chi phí hoạt động phát sinh',
                approval_status: 'APPROVED',
                invoice_number: invoiceNo || null,
                created_by: currentAdmin ? (currentAdmin.fullName || currentAdmin.username) : null
            };

            expenses.unshift(newExpense);
            localStorage.setItem(STORAGE_KEYS.OPERATING_EXPENSES, JSON.stringify(expenses));

            // Cập nhật lại Master PnL Report
            try {
                const storedMaster = JSON.parse(localStorage.getItem(STORAGE_KEYS.COSTS_MASTER) || '{}');
                if (storedMaster && storedMaster.pnl_reports && storedMaster.pnl_reports['this_month']) {
                    const pnl = storedMaster.pnl_reports['this_month'];
                    if (isHQ) {
                        pnl.hq_opex = (pnl.hq_opex || 0) + newExpense.amount;
                        if (!pnl.hq_expenses_by_cat) pnl.hq_expenses_by_cat = {};
                        pnl.hq_expenses_by_cat[catCode] = (pnl.hq_expenses_by_cat[catCode] || 0) + newExpense.amount;
                    } else if (pnl.branches && pnl.branches[branchCode]) {
                        const b = pnl.branches[branchCode];
                        b.total_opex += newExpense.amount;
                        b.profit_after_opex -= newExpense.amount;
                        if (!b.opex_by_category) b.opex_by_category = {};
                        b.opex_by_category[catCode] = (b.opex_by_category[catCode] || 0) + newExpense.amount;
                    }

                    if (pnl.consolidated) {
                        pnl.consolidated.total_opex += newExpense.amount;
                        pnl.consolidated.profit_after_opex -= newExpense.amount;
                    }
                    localStorage.setItem(STORAGE_KEYS.COSTS_MASTER, JSON.stringify(storedMaster));
                }
            } catch (err) {
                console.warn('[FE-05N] Could not update pnl cache on new expense:', err);
            }

            return { success: true, expense: newExpense };
        },

        exportCostsExcel: async function (branchCode = 'ALL', periodKey = 'this_month') {
            this._assertServiceAccess('FINANCE_BI', 'export');
            await simulateNetworkDelay(150);
            const report = await this.getPnlReport(branchCode, periodKey);
            const benchmark = await this.getBranchBenchmark(periodKey);
            const productivity = await this.getBranchProductivity();
            const { data: productMargins } = await this.getProductMargins();
            const { data: expenses } = await this.getOperatingExpenses({ branchCode, periodKey, page: 1, pageSize: 1000 });

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            // ==========================================
            // SHEET 1: BÁO CÁO LÃI LỖ (P&L STATEMENT)
            // ==========================================
            const sheetPnl = workbook.addWorksheet('Báo Cáo P&L Kỳ');

            sheetPnl.mergeCells('A1:D1');
            const t1 = sheetPnl.getRow(1);
            t1.getCell(1).value = `BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH (P&L) — RÊVE CAFÉ & TEA`;
            t1.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t1.height = 28;

            sheetPnl.mergeCells('A2:D2');
            const s1 = sheetPnl.getRow(2);
            s1.getCell(1).value = `Đơn vị: ${report.scope_name} | Kỳ: ${report.period_label} | Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`;
            s1.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF7A6E65' } };
            s1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            s1.height = 20;

            sheetPnl.addRow([]);

            const hPnl = sheetPnl.addRow(['Khoản Mục Báo Cáo', 'Giá Trị (VNĐ)', 'Tỷ Trọng (%)', 'Định Mức / Ghi Chú']);
            hPnl.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            hPnl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            hPnl.alignment = { horizontal: 'center', vertical: 'middle' };
            hPnl.height = 24;

            const netRev = report.net_revenue || 1;

            const pnlRowsData = [
                { label: 'I. DOANH THU & GIẢM TRỪ BÁN HÀNG', isHeader: true },
                { label: '1. Doanh thu bán hàng gộp (Gross Sales)', val: report.gross_sales, pct: report.gross_sales ? Number(((report.gross_sales / netRev) * 100).toFixed(1)) : 0, note: 'Tổng giá niêm yết' },
                { label: '2. Giảm giá, Voucher & Flash Sale', val: -report.discount_amount, pct: report.discount_amount ? Number(((report.discount_amount / netRev) * 100).toFixed(1)) : 0, note: 'Khuyến mãi bán lẻ' },
                { label: '3. DOANH THU THUẦN (1 - 2)', val: report.net_revenue, pct: 100.0, note: 'Cơ sở tính toán tỷ trọng', isHighlight: true, color: 'FF1565C0' },
                { label: 'II. GIÁ VỐN HÀNG BÁN (COGS)', isHeader: true },
                { label: '4. Chi phí nguyên liệu Cà phê & Trà', val: report.cogs_breakdown ? report.cogs_breakdown.tea_coffee : Math.round(report.cogs * 0.42), pct: Number(((report.cogs * 0.42 / netRev) * 100).toFixed(1)), note: '42% cơ cấu COGS' },
                { label: '5. Chi phí sữa tươi, sữa đặc & kem béo', val: report.cogs_breakdown ? report.cogs_breakdown.milk_dairy : Math.round(report.cogs * 0.26), pct: Number(((report.cogs * 0.26 / netRev) * 100).toFixed(1)), note: '26% cơ cấu COGS' },
                { label: '6. Chi phí siro, Puree & sốt pha chế', val: report.cogs_breakdown ? report.cogs_breakdown.syrup_flavor : Math.round(report.cogs * 0.14), pct: Number(((report.cogs * 0.14 / netRev) * 100).toFixed(1)), note: '14% cơ cấu COGS' },
                { label: '7. Chi phí topping các loại', val: report.cogs_breakdown ? report.cogs_breakdown.toppings : Math.round(report.cogs * 0.10), pct: Number(((report.cogs * 0.10 / netRev) * 100).toFixed(1)), note: '10% cơ cấu COGS' },
                { label: '8. Chi phí bao bì, ly nắp & túi mang đi', val: report.cogs_breakdown ? report.cogs_breakdown.packaging : Math.round(report.cogs * 0.08), pct: Number(((report.cogs * 0.08 / netRev) * 100).toFixed(1)), note: '8% cơ cấu COGS' },
                { label: 'TỔNG GIÁ VỐN HÀNG BÁN (COGS)', val: report.cogs, pct: Number(((report.cogs / netRev) * 100).toFixed(1)), note: 'Định mức: <= 32%', isHighlight: true, color: 'FFC2410C' },
                { label: 'III. LỢI NHUẬN GỘP (DOANH THU THUẦN - COGS)', val: report.gross_profit, pct: report.gross_margin_pct, note: 'Biên LN Gộp chuẩn', isHighlight: true, color: 'FF00796B' },
                { label: 'IV. CHI PHÍ VẬN HÀNH (OPEX)', isHeader: true },
                { label: '9. Chi phí thuê mặt bằng (Rent)', val: report.opex_by_category ? (report.opex_by_category['RENT'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['RENT'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Định biên: <= 15%' },
                { label: '10. Chi phí nhân sự & lương thưởng (Labor)', val: report.opex_by_category ? (report.opex_by_category['LABOR'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['LABOR'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Định biên: <= 16%' },
                { label: '11. Điện, nước, viễn thông (Utilities)', val: report.opex_by_category ? (report.opex_by_category['UTILITIES'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['UTILITIES'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Định biên: <= 4%' },
                { label: '12. Khấu hao thiết bị TSCĐ & Fitout', val: report.opex_by_category ? (report.opex_by_category['DEPRECIATION'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['DEPRECIATION'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Khấu hao 36 tháng' },
                { label: '13. Bảo trì máy móc & cơ sở vật chất', val: report.opex_by_category ? (report.opex_by_category['MAINTENANCE'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['MAINTENANCE'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Bảo trì máy pha định kỳ' },
                { label: '14. Tiếp thị & quảng cáo (Marketing)', val: report.opex_by_category ? (report.opex_by_category['MARKETING'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['MARKETING'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Phân bổ chiến dịch' },
                { label: '15. Quản lý & phần mềm Cloud ERP', val: report.opex_by_category ? (report.opex_by_category['ADMIN'] || 0) : 0, pct: Number((((report.opex_by_category ? report.opex_by_category['ADMIN'] || 0 : 0) / netRev) * 100).toFixed(1)), note: 'Hạ tầng hệ thống' },
                { label: 'TỔNG CHI PHÍ VẬN HÀNH (OPEX)', val: report.total_opex, pct: report.opex_ratio_pct, note: 'Tỷ lệ OPEX / DTT', isHighlight: true, color: 'FFB91C1C' },
                { label: 'V. LỢI NHUẬN SAU CHI PHÍ VẬN HÀNH (P&L)', val: report.profit_after_opex, pct: report.operating_margin_pct, note: report.health_status, isHighlight: true, color: 'FF2E7D32' }
            ];

            pnlRowsData.forEach(item => {
                if (item.isHeader) {
                    const r = sheetPnl.addRow([item.label, '', '', '']);
                    r.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF2C1810' } };
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3EFEA' } };
                    r.height = 22;
                } else {
                    const r = sheetPnl.addRow([item.label, item.val, `${item.pct}%`, item.note]);
                    r.alignment = { vertical: 'middle' };
                    r.getCell(2).numFmt = '#,##0 "đ"';
                    r.getCell(3).alignment = { horizontal: 'right' };

                    if (item.isHighlight) {
                        r.font = { name: 'Calibri', size: 11, bold: true, color: { argb: item.color || 'FF2C1810' } };
                        r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBF9F6' } };
                        r.height = 24;
                    }
                }
            });

            sheetPnl.columns = [{ width: 42 }, { width: 22 }, { width: 16 }, { width: 28 }];

            // ==========================================
            // SHEET 2: SỔ CHI PHÍ VẬN HÀNH (OPEX LEDGER)
            // ==========================================
            const sheetExp = workbook.addWorksheet('Sổ Chi Phí Vận Hành');

            const hExp = sheetExp.addRow([
                'STT',
                'Mã Phiếu',
                'Ngày Ghi Nhận',
                'Chi Nhánh',
                'Khoản Mục Chi Phí',
                'Tính Chất Chi Phí',
                'Số Tiền (VNĐ)',
                'Trạng Thái',
                'Nội Dung / Diễn Giải'
            ]);
            hExp.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            hExp.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            hExp.alignment = { horizontal: 'center', vertical: 'middle' };
            hExp.height = 24;

            expenses.forEach((e, idx) => {
                const r = sheetExp.addRow([
                    idx + 1,
                    e.expense_code,
                    e.incurred_date,
                    e.branch_name || 'Hội sở HQ',
                    e.category_name,
                    e.cost_nature === 'DIRECT_STORE' ? 'Trực tiếp cửa hàng' : 'Chi phí chung HQ',
                    Number(e.amount),
                    e.approval_status === 'APPROVED' ? 'Đã duyệt' : 'Chờ duyệt',
                    e.description
                ]);
                r.alignment = { vertical: 'middle' };
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(2).alignment = { horizontal: 'center' };
                r.getCell(3).alignment = { horizontal: 'center' };
                r.getCell(6).alignment = { horizontal: 'center' };
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).alignment = { horizontal: 'center' };

                if (idx % 2 === 1) {
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFBF7' } };
                }
            });

            sheetExp.columns = [
                { width: 6 },
                { width: 22 },
                { width: 14 },
                { width: 20 },
                { width: 26 },
                { width: 20 },
                { width: 18 },
                { width: 14 },
                { width: 45 }
            ];

            // ==========================================
            // SHEET 3: GIÁ VỐN & BIÊN LN SẢN PHẨM (COGS)
            // ==========================================
            const sheetCogs = workbook.addWorksheet('Giá Vốn & Biên Lợi Nhuận');

            const hCogs = sheetCogs.addRow([
                'Mã SKU',
                'Tên Sản Phẩm / Món',
                'Danh Mục',
                'Sản Lượng Bán (Ly/Cái)',
                'Giá Bán Niêm Yết (VNĐ)',
                'Giá Vốn Đơn Vị (VNĐ)',
                'Doanh Thu Thuần (VNĐ)',
                'Tổng Giá Vốn (COGS)',
                'Lợi Nhuận Gộp (VNĐ)',
                'Biên Lợi Nhuận Gộp (%)',
                'Đánh Giá Định Biên'
            ]);
            hCogs.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            hCogs.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            hCogs.alignment = { horizontal: 'center', vertical: 'middle' };
            hCogs.height = 24;

            productMargins.forEach((p, idx) => {
                const r = sheetCogs.addRow([
                    p.sku,
                    p.product_name,
                    p.category,
                    p.units_sold,
                    p.unit_price,
                    p.unit_cogs,
                    p.net_revenue,
                    p.total_cogs,
                    p.gross_profit,
                    `${p.gross_margin_pct}%`,
                    p.margin_grade === 'HIGH' ? 'Rất cao (> 70%)' : (p.margin_grade === 'STANDARD' ? 'Đạt chuẩn (62-70%)' : 'Cần kiểm soát (< 62%)')
                ]);
                r.alignment = { vertical: 'middle' };
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(4).numFmt = '#,##0';
                r.getCell(5).numFmt = '#,##0 "đ"';
                r.getCell(6).numFmt = '#,##0 "đ"';
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).numFmt = '#,##0 "đ"';
                r.getCell(9).numFmt = '#,##0 "đ"';
                r.getCell(10).alignment = { horizontal: 'center' };
                r.getCell(11).alignment = { horizontal: 'center' };

                if (idx % 2 === 1) {
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFBF7' } };
                }
            });

            sheetCogs.columns = [
                { width: 14 },
                { width: 30 },
                { width: 16 },
                { width: 18 },
                { width: 18 },
                { width: 18 },
                { width: 20 },
                { width: 18 },
                { width: 18 },
                { width: 16 },
                { width: 22 }
            ];

            // ==========================================
            // SHEET 4: NĂNG SUẤT & ĐỐI SOÁT 6 CHI NHÁNH
            // ==========================================
            const sheetBm = workbook.addWorksheet('Hiệu Quả & Năng Suất 6 CN');

            const hBm = sheetBm.addRow([
                'Mã CN',
                'Tên Chi Nhánh',
                'Quy Mô (m²)',
                'Chỗ Ngồi',
                'Định Biên (NV)',
                'Giờ Công / Tháng',
                'Doanh Thu Thuần',
                'Mặt Bằng / DTT (%)',
                'Lương / DTT (%)',
                'Doanh Thu / m²',
                'Doanh Thu / Ghế',
                'Doanh Thu / Nhân Viên',
                'Doanh Thu / Giờ Công',
                'Đơn / Giờ Công'
            ]);
            hBm.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            hBm.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            hBm.alignment = { horizontal: 'center', vertical: 'middle' };
            hBm.height = 24;

            productivity.forEach((b, idx) => {
                const r = sheetBm.addRow([
                    b.branch_code,
                    b.branch_name,
                    b.area_sqm,
                    b.seating_capacity,
                    b.staff_headcount,
                    b.total_hours_worked,
                    b.net_revenue,
                    `${b.rent_ratio_pct}%`,
                    `${b.labor_ratio_pct}%`,
                    b.rev_per_sqm,
                    b.rev_per_seat,
                    b.rev_per_staff,
                    b.rev_per_hour,
                    b.orders_per_hour
                ]);
                r.alignment = { vertical: 'middle' };
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(3).alignment = { horizontal: 'center' };
                r.getCell(4).alignment = { horizontal: 'center' };
                r.getCell(5).alignment = { horizontal: 'center' };
                r.getCell(6).numFmt = '#,##0';
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).alignment = { horizontal: 'center' };
                r.getCell(9).alignment = { horizontal: 'center' };
                r.getCell(10).numFmt = '#,##0 "đ"';
                r.getCell(11).numFmt = '#,##0 "đ"';
                r.getCell(12).numFmt = '#,##0 "đ"';
                r.getCell(13).numFmt = '#,##0 "đ"';
                r.getCell(14).alignment = { horizontal: 'center' };

                if (idx % 2 === 1) {
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFBF7' } };
                }
            });

            sheetBm.columns = [
                { width: 12 },
                { width: 24 },
                { width: 14 },
                { width: 12 },
                { width: 14 },
                { width: 18 },
                { width: 18 },
                { width: 16 },
                { width: 16 },
                { width: 18 },
                { width: 18 },
                { width: 20 },
                { width: 18 },
                { width: 16 }
            ];

            const buffer = await workbook.xlsx.writeBuffer();
            const nowEx = new Date();
            const pad2 = n => String(n).padStart(2, '0');
            const stamp = `${nowEx.getFullYear()}${pad2(nowEx.getMonth() + 1)}${pad2(nowEx.getDate())}_${pad2(nowEx.getHours())}${pad2(nowEx.getMinutes())}`;
            const fileName = `REVE_ChiPhi_LoiNhuan_${stamp}.xlsx`;

            if (typeof Blob !== 'undefined') {
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                if (typeof saveAs !== 'undefined') {
                    saveAs(blob, fileName);
                } else if (typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = fileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                }
            }

            return { success: true, fileName, sheetCount: 4 };
        },

        exportCogsExcel: async function (filters = {}) {
            this._assertServiceAccess('FINANCE_BI', 'export');
            await simulateNetworkDelay(120);
            const { data: productMargins } = await this.getProductMargins(filters);

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            const sheetCogs = workbook.addWorksheet('Giá Vốn & Biên Lợi Nhuận');

            sheetCogs.mergeCells('A1:K1');
            const t = sheetCogs.getRow(1);
            t.getCell(1).value = 'BÁO CÁO GIÁ VỐN & BIÊN LỢI NHUẬN SẢN PHẨM — RÊVE CAFÉ & TEA';
            t.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF8C292E' } };
            t.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
            t.height = 28;

            sheetCogs.addRow([]);

            const hCogs = sheetCogs.addRow([
                'Mã SKU',
                'Tên Sản Phẩm / Món',
                'Danh Mục',
                'Sản Lượng Bán (Ly/Cái)',
                'Giá Bán Niêm Yết (VNĐ)',
                'Giá Vốn Đơn Vị (VNĐ)',
                'Doanh Thu Thuần (VNĐ)',
                'Tổng Giá Vốn (COGS)',
                'Lợi Nhuận Gộp (VNĐ)',
                'Biên Lợi Nhuận Gộp (%)',
                'Đánh Giá Định Biên'
            ]);
            hCogs.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            hCogs.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            hCogs.alignment = { horizontal: 'center', vertical: 'middle' };
            hCogs.height = 24;

            productMargins.forEach((p, idx) => {
                const r = sheetCogs.addRow([
                    p.sku,
                    p.product_name,
                    p.category,
                    p.units_sold,
                    p.unit_price,
                    p.unit_cogs,
                    p.net_revenue,
                    p.total_cogs,
                    p.gross_profit,
                    `${p.gross_margin_pct}%`,
                    p.margin_grade === 'HIGH' ? 'Rất cao (> 70%)' : (p.margin_grade === 'STANDARD' ? 'Đạt chuẩn (62-70%)' : 'Cần kiểm soát (< 62%)')
                ]);
                r.alignment = { vertical: 'middle' };
                r.getCell(1).alignment = { horizontal: 'center' };
                r.getCell(4).numFmt = '#,##0';
                r.getCell(5).numFmt = '#,##0 "đ"';
                r.getCell(6).numFmt = '#,##0 "đ"';
                r.getCell(7).numFmt = '#,##0 "đ"';
                r.getCell(8).numFmt = '#,##0 "đ"';
                r.getCell(9).numFmt = '#,##0 "đ"';
                r.getCell(10).alignment = { horizontal: 'center' };
                r.getCell(11).alignment = { horizontal: 'center' };

                if (idx % 2 === 1) {
                    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDFBF7' } };
                }
            });

            sheetCogs.columns = [
                { width: 14 },
                { width: 30 },
                { width: 16 },
                { width: 18 },
                { width: 18 },
                { width: 18 },
                { width: 20 },
                { width: 18 },
                { width: 18 },
                { width: 16 },
                { width: 22 }
            ];

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const todayStr = new Date().toISOString().split('T')[0];
            const fileName = `reve_gia_von_bien_loi_nhuan_${todayStr}.xlsx`;

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            return { success: true, fileName, rowCount: productMargins.length };
        },

        exportExpensesOnlyExcel: async function (filters = {}) {
            this._assertServiceAccess('FINANCE_BI', 'export');
            await simulateNetworkDelay(120);
            const { data: expenses } = await this.getOperatingExpenses({ ...filters, page: 1, pageSize: 2000 });

            if (typeof ExcelJS === 'undefined') {
                throw new Error('Thư viện ExcelJS chưa được tải.');
            }

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'Rêve Café & Tea Admin';
            workbook.created = new Date();

            const sheet = workbook.addWorksheet('Sổ Chi Phí');
            const h = sheet.addRow(['STT', 'Mã Phiếu', 'Ngày Ghi Nhận', 'Chi Nhánh', 'Khoản Mục', 'Tính Chất', 'Số Tiền (VNĐ)', 'Trạng Thái', 'Nội Dung']);
            h.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };

            expenses.forEach((e, idx) => {
                const r = sheet.addRow([
                    idx + 1,
                    e.expense_code,
                    e.incurred_date,
                    e.branch_name,
                    e.category_name,
                    e.cost_nature,
                    Number(e.amount),
                    e.approval_status,
                    e.description
                ]);
                r.getCell(7).numFmt = '#,##0 "đ"';
            });

            sheet.columns = [{ width: 6 }, { width: 22 }, { width: 14 }, { width: 20 }, { width: 24 }, { width: 16 }, { width: 18 }, { width: 14 }, { width: 40 }];

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const fileName = `reve_so_chi_phi_opex_${new Date().toISOString().split('T')[0]}.xlsx`;

            if (typeof saveAs !== 'undefined') {
                saveAs(blob, fileName);
            } else {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

            return { success: true, fileName, rowCount: expenses.length };
        },


        getSettings: async function () {
            await simulateNetworkDelay(100);
            return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
        },

        saveSettings: async function (newSettings) {
            this._assertServiceAccess('SYSTEM', 'edit');
            await simulateNetworkDelay(150);
            const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
            const storeName = String(newSettings.storeName ?? current.storeName ?? '').trim();
            const contactEmail = String(newSettings.contactEmail ?? current.contactEmail ?? '').trim();
            const hotline = String(newSettings.hotline ?? current.hotline ?? '').trim();
            const openingHours = String(newSettings.openingHours ?? current.openingHours ?? '').trim();
            const shippingFee = Number(newSettings.shippingFee ?? current.shippingFee ?? 0);
            const freeShippingMinOrder = Number(newSettings.freeShippingMinOrder ?? current.freeShippingMinOrder ?? 0);
            const taxRate = Number(newSettings.taxRate ?? current.taxRate ?? 8);
            const lowStockThreshold = Number(newSettings.lowStockThreshold ?? current.lowStockThreshold ?? 15);

            if (!storeName) throw new Error('Tên thương hiệu không được để trống.');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) throw new Error('Email liên hệ không đúng định dạng.');
            if (!/^[0-9\s.+()-]{6,20}$/.test(hotline)) throw new Error('Hotline không đúng định dạng.');
            if (!/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/.test(openingHours)) throw new Error('Giờ phục vụ phải theo định dạng HH:mm - HH:mm.');
            if (Number.isNaN(shippingFee) || shippingFee < 0) throw new Error('Phí giao hàng cố định không được âm.');
            if (Number.isNaN(freeShippingMinOrder) || freeShippingMinOrder < 0) throw new Error('Đơn tối thiểu miễn phí giao hàng không được âm.');
            if (Number.isNaN(taxRate) || taxRate < 0 || taxRate > 20) throw new Error('Thuế VAT phải nằm trong khoảng 0% - 20%.');
            if (Number.isNaN(lowStockThreshold) || lowStockThreshold < 1 || lowStockThreshold > 90) throw new Error('Ngưỡng cảnh báo tồn kho phải từ 1% đến 90%.');

            const merged = {
                ...current,
                ...newSettings,
                storeName,
                contactEmail,
                hotline,
                openingHours,
                shippingFee,
                freeShippingMinOrder,
                taxRate,
                lowStockThreshold,
                updatedAt: new Date().toISOString()
            };
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));

            const trackedKeys = ['storeName', 'brandSlogan', 'hotline', 'contactEmail', 'address', 'openingHours', 'shippingFee', 'freeShippingMinOrder', 'taxRate', 'lowStockThreshold', 'paymentBank'];
            const beforeDiff = {};
            const afterDiff = {};
            trackedKeys.forEach(k => {
                if (current[k] !== merged[k]) {
                    beforeDiff[k] = current[k] ?? null;
                    afterDiff[k] = merged[k] ?? null;
                }
            });

            this.logActivity({
                actionType: 'SETTINGS_UPDATE',
                actionDesc: `Cập nhật cấu hình hệ thống (VAT ${merged.taxRate}%, phí giao hàng ${Number(merged.shippingFee).toLocaleString('vi-VN')} đ)`,
                targetType: 'SETTINGS',
                targetName: merged.storeName || 'Rêve Café & Tea',
                beforeValue: beforeDiff,
                afterValue: afterDiff,
                result: 'SUCCESS'
            });
            return merged;
        },

        validateRoleAndScope: function (roleCode, scopeBranch) {
            const OFFICIAL_BRANCHES = ['HCM-01', 'HCM-02', 'HCM-03', 'HN-01', 'HN-02', 'DN-01'];
            const OFFICIAL_MARKETS = ['MARKET:HCM', 'MARKET:HN', 'MARKET:DN'];
            const role = String(roleCode || '').toUpperCase().replace(/^ROLE_/, '');
            const scope = String(scopeBranch || '').trim().toUpperCase();

            if (!scope) {
                throw new Error('Phạm vi dữ liệu không được để trống.');
            }
            if (scope === 'DN-02') {
                throw new Error('Chi nhánh DN-02 không tồn tại trong hệ thống chính thức.');
            }
            if (role === 'SUPER_ADMIN') {
                if (scope !== 'ALL' && scope !== 'GLOBAL') {
                    throw new Error('Quản trị viên toàn hệ thống bắt buộc có phạm vi Toàn chuỗi.');
                }
                return 'ALL';
            }
            if (role === 'OPS_MANAGER' || role === 'ACCOUNTANT') {
                if (scope === 'ALL' || scope === 'GLOBAL') return 'ALL';
                if (OFFICIAL_MARKETS.includes(scope)) return scope;
                throw new Error(`Vai trò "${formatRoleName(role)}" chỉ nhận phạm vi Toàn chuỗi hoặc Thị trường (HCM, HN, DN).`);
            }
            if (['STORE_MANAGER', 'SHIFT_LEADER', 'BARISTA', 'CASHIER'].includes(role)) {
                if (!OFFICIAL_BRANCHES.includes(scope)) {
                    throw new Error(`Vai trò "${formatRoleName(role)}" bắt buộc gắn phạm vi một chi nhánh chính thức (không được chọn Toàn chuỗi).`);
                }
                return scope;
            }
            if (role === 'INVENTORY_STAFF') {
                if (scope === 'ALL' || scope === 'GLOBAL') return 'ALL';
                if (OFFICIAL_BRANCHES.includes(scope)) return scope;
                throw new Error('Quản lý kho chỉ nhận phạm vi Toàn chuỗi hoặc một chi nhánh chính thức.');
            }
            throw new Error(`Vai trò "${role}" không hợp lệ.`);
        },

        detectAccountConflicts: function (usersList) {
            const users = Array.isArray(usersList) ? usersList : this.ensureV2AccountsSeeded();
            const empMap = {};
            const emailMap = {};
            const conflicts = [];
            users.forEach(u => {
                if (u.employeeCode) {
                    const code = String(u.employeeCode).trim().toUpperCase();
                    if (!empMap[code]) empMap[code] = [];
                    empMap[code].push(u.username);
                }
                if (u.email) {
                    const em = String(u.email).trim().toLowerCase();
                    if (!emailMap[em]) emailMap[em] = [];
                    emailMap[em].push(u.username);
                }
            });
            Object.entries(empMap).forEach(([code, names]) => {
                if (names.length > 1) {
                    conflicts.push({ type: 'DUPLICATE_EMPLOYEE_CODE', key: code, usernames: names, message: `Mã nhân viên ${code} đang gắn cho nhiều tài khoản: ${names.join(', ')}` });
                }
            });
            Object.entries(emailMap).forEach(([em, names]) => {
                if (names.length > 1) {
                    conflicts.push({ type: 'DUPLICATE_EMAIL', key: em, usernames: names, message: `Email công vụ ${em} đang dùng trùng bởi: ${names.join(', ')}` });
                }
            });
            return conflicts;
        },

        ensureV2AccountsSeeded: function () {
            if (window.ReveSession?.mode !== 'DEMO') return [];
            let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
            const v2Profiles = [
                { id: 1, username: 'admin', password: 'reve123456', fullName: 'Nguyễn Hoàng Long', employeeCode: 'NV-001', email: 'admin@reve.vn', role: 'SUPER_ADMIN', scopeBranch: 'ALL', lastLoginAt: '2026-11-30T08:15:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 4, username: 'lan.tran', password: 'reve123456', fullName: 'Trần Thị Mai Lan', employeeCode: 'NV-002', email: 'nv-002@reve.vn', role: 'OPS_MANAGER', scopeBranch: 'ALL', lastLoginAt: '2026-11-30T08:40:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 5, username: 'my.pham', password: 'reve123456', fullName: 'Phạm Thị Thảo My', employeeCode: 'NV-004', email: 'nv-004@reve.vn', role: 'ACCOUNTANT', scopeBranch: 'ALL', lastLoginAt: '2026-11-29T16:20:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 6, username: 'khoi.vu', password: 'reve123456', fullName: 'Vũ Minh Khôi', employeeCode: 'NV-005', email: 'nv-005@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-01', lastLoginAt: '2026-11-30T07:05:00+07:00', status: 'ACTIVE', createdAt: '2024-12-01T08:00:00Z' },
                { id: 7, username: 'quang.trinh', password: 'reve123456', fullName: 'Trịnh Đình Quang', employeeCode: 'NV-017', email: 'nv-017@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-02', lastLoginAt: '2026-11-30T07:12:00+07:00', status: 'ACTIVE', createdAt: '2025-02-01T08:00:00Z' },
                { id: 8, username: 'vy.tran', password: 'reve123456', fullName: 'Trần Thảo Vy', employeeCode: 'NV-027', email: 'nv-027@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HCM-03', lastLoginAt: '2026-11-30T07:18:00+07:00', status: 'ACTIVE', createdAt: '2025-05-01T08:00:00Z' },
                { id: 9, username: 'vinh.pham', password: 'reve123456', fullName: 'Phạm Quang Vinh', employeeCode: 'NV-035', email: 'nv-035@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HN-01', lastLoginAt: '2026-11-30T07:02:00+07:00', status: 'ACTIVE', createdAt: '2025-06-01T08:00:00Z' },
                { id: 10, username: 'phuoc.nguyen', password: 'reve123456', fullName: 'Nguyễn Hữu Phước', employeeCode: 'NV-045', email: 'nv-045@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'DN-01', lastLoginAt: '2026-11-30T07:09:00+07:00', status: 'ACTIVE', createdAt: '2025-07-01T08:00:00Z' },
                { id: 11, username: 'linh.duong', password: 'reve123456', fullName: 'Dương Ngọc Linh', employeeCode: 'NV-053', email: 'nv-053@reve.vn', role: 'STORE_MANAGER', scopeBranch: 'HN-02', lastLoginAt: '2026-11-30T07:00:00+07:00', status: 'ACTIVE', createdAt: '2025-09-01T08:00:00Z' },
                { id: 12, username: 'linh.bui', password: 'reve123456', fullName: 'Bùi Thảo Linh', employeeCode: 'NV-007', email: 'nv-007@reve.vn', role: 'SHIFT_LEADER', scopeBranch: 'HCM-01', lastLoginAt: null, status: 'ACTIVE', createdAt: '2025-10-01T08:00:00Z' },
                { id: 13, username: 'hung.nguyen', password: 'reve123456', fullName: 'Nguyễn Văn Hùng', employeeCode: 'NV-008', email: 'nv-008@reve.vn', role: 'BARISTA', scopeBranch: 'HCM-01', lastLoginAt: null, status: 'ACTIVE', createdAt: '2025-10-01T08:00:00Z' },
                { id: 14, username: 'ngoc.vo', password: 'reve123456', fullName: 'Võ Thị Bích Ngọc', employeeCode: 'NV-011', email: 'nv-011@reve.vn', role: 'CASHIER', scopeBranch: 'HCM-01', lastLoginAt: null, status: 'ACTIVE', createdAt: '2025-10-01T08:00:00Z' },
                { id: 15, username: 'phi.ly', password: 'reve123456', fullName: 'Lý Hoàng Phi', employeeCode: 'NV-015', email: 'nv-015@reve.vn', role: 'INVENTORY_STAFF', scopeBranch: 'HCM-01', lastLoginAt: null, status: 'ACTIVE', createdAt: '2025-10-01T08:00:00Z' }
            ];
            let changed = false;
            // Loại bỏ 2 tài khoản demo cũ không gắn mã nhân viên (donhang, kho) nếu tồn tại từ localStorage cũ
            const filteredUsers = users.filter(u => !((u.username === 'donhang' || u.username === 'kho') && !u.employeeCode));
            if (filteredUsers.length !== users.length) {
                users = filteredUsers;
                changed = true;
            }
            // Chuẩn hóa role cũ WAREHOUSE_MANAGER -> INVENTORY_STAFF nếu có mã nhân viên hợp lệ
            users.forEach(u => {
                if (u.role === 'WAREHOUSE_MANAGER' && u.employeeCode) {
                    u.role = 'INVENTORY_STAFF';
                    u.roleName = getRoleName('INVENTORY_STAFF');
                    changed = true;
                }
            });
            v2Profiles.forEach(p => {
                const existing = users.find(u => u.username === p.username);
                if (!existing) {
                    users.push({ ...p, roleName: getRoleName(p.role) });
                    changed = true;
                } else {
                    if (!existing.scopeBranch || (p.employeeCode && !existing.employeeCode)) {
                        existing.scopeBranch = existing.scopeBranch || p.scopeBranch;
                        existing.employeeCode = existing.employeeCode || p.employeeCode;
                        existing.lastLoginAt = existing.lastLoginAt ?? p.lastLoginAt;
                        changed = true;
                    }
                    if (p.username === 'admin' && existing.fullName.includes('Super Admin')) {
                        existing.fullName = p.fullName;
                        changed = true;
                    }
                    if (p.username === 'my.pham' && existing.role !== 'ACCOUNTANT') {
                        existing.role = 'ACCOUNTANT';
                        changed = true;
                    }
                    const nextRoleName = getRoleName(existing.role);
                    if (existing.roleName !== nextRoleName) {
                        existing.roleName = nextRoleName;
                        changed = true;
                    }
                }
            });
            if (changed) {
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
            }
            return users;
        },

        getAdminUsers: async function (filters = {}) {
            this._assertServiceAccess('SYSTEM', 'view');
            await simulateNetworkDelay(90);
            let users = this.ensureV2AccountsSeeded();
            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                users = users.filter(u =>
                    (u.username || '').toLowerCase().includes(q) ||
                    (u.fullName || '').toLowerCase().includes(q) ||
                    (u.email || '').toLowerCase().includes(q) ||
                    (u.employeeCode || '').toLowerCase().includes(q)
                );
            }
            if (filters.role && filters.role !== 'ALL') {
                users = users.filter(u => {
                    if (u.role === filters.role) return true;
                    if (Array.isArray(u.roleScopes)) {
                        return u.roleScopes.some(rs => rs.isActive !== false && (rs.roleCode || rs.role) === filters.role);
                    }
                    return false;
                });
            }
            if (filters.scopeBranch && filters.scopeBranch !== 'ALL') {
                const sb = filters.scopeBranch;
                users = users.filter(u => {
                    const userScope = u.scopeBranch || 'ALL';
                    if (sb === 'GLOBAL') return userScope === 'ALL' || userScope === 'GLOBAL';
                    if (sb.startsWith('MARKET:')) {
                        const mkt = sb.replace('MARKET:', '');
                        return userScope === sb || userScope.startsWith(`${mkt}-`);
                    }
                    return userScope === sb;
                });
            }
            if (filters.status && filters.status !== 'ALL') {
                users = users.filter(u => (u.status || 'ACTIVE') === filters.status);
            }
            return users.map(u => {
                const { password, ...safeUser } = u;
                return safeUser;
            });
        },

        saveAdminUser: async function (userData) {
            const isEdit = Boolean(userData && userData.id);
            this._assertServiceAccess('SYSTEM', isEdit ? 'edit' : 'create');
            await simulateNetworkDelay(150);
            const users = this.ensureV2AccountsSeeded();
            const current = this.getCurrentAdmin();

            const cleanUsername = String(userData.username || '').trim();
            const cleanFullName = String(userData.fullName || '').trim();
            const cleanEmail = String(userData.email || '').trim();
            const cleanEmpCode = userData.employeeCode ? String(userData.employeeCode).trim().toUpperCase() : null;

            if (!cleanUsername) throw new Error('Tên đăng nhập không được để trống.');
            if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUsername)) {
                throw new Error('Tên đăng nhập phải dài 3-40 ký tự, chỉ gồm chữ cái, số, dấu chấm, gạch dưới hoặc gạch ngang.');
            }
            if (!cleanFullName) throw new Error('Họ tên nhân viên không được để trống.');
            if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                throw new Error('Email công vụ không đúng định dạng.');
            }

            const roleCode = String(userData.role || 'STORE_MANAGER').toUpperCase();
            const validatedScope = this.validateRoleAndScope(roleCode, userData.scopeBranch);

            // Chống tự nâng quyền
            if (current && current.role !== 'SUPER_ADMIN' && roleCode === 'SUPER_ADMIN') {
                throw new Error('403 Forbidden: Không được phép cấp quyền Quản trị viên toàn hệ thống.');
            }

            // Kiểm tra trùng tên đăng nhập, mã nhân viên, email
            const selfId = isEdit ? Number(userData.id) : null;
            if (users.some(u => u.id !== selfId && String(u.username || '').toLowerCase() === cleanUsername.toLowerCase())) {
                throw new Error(`Tên đăng nhập "${cleanUsername}" đã tồn tại.`);
            }
            if (cleanEmpCode && users.some(u => u.id !== selfId && String(u.employeeCode || '').trim().toUpperCase() === cleanEmpCode)) {
                throw new Error(`Mã nhân viên "${cleanEmpCode}" đã được liên kết với một tài khoản khác.`);
            }
            if (cleanEmail && users.some(u => u.id !== selfId && String(u.email || '').trim().toLowerCase() === cleanEmail.toLowerCase())) {
                throw new Error(`Email công vụ "${cleanEmail}" đã được sử dụng bởi tài khoản khác.`);
            }

            // Chuẩn hóa danh sách roleScopes nếu có
            let normalizedRoleScopes = undefined;
            if (Array.isArray(userData.roleScopes) && userData.roleScopes.length > 0) {
                normalizedRoleScopes = userData.roleScopes.map(rs => {
                    const rc = String(rs.roleCode || rs.role || '').toUpperCase();
                    if (current && current.role !== 'SUPER_ADMIN' && rc === 'SUPER_ADMIN') {
                        throw new Error('403 Forbidden: Không được phép cấp quyền Quản trị viên toàn hệ thống.');
                    }
                    const rawScope = rs.scopeType === 'GLOBAL' ? 'ALL' : (rs.scopeType === 'MARKET' ? `MARKET:${rs.marketId}` : rs.branchId);
                    const vScope = this.validateRoleAndScope(rc, rawScope);
                    const sType = vScope === 'ALL' ? 'GLOBAL' : (vScope.startsWith('MARKET:') ? 'MARKET' : 'BRANCH');
                    return {
                        roleCode: rc,
                        scopeType: sType,
                        marketId: sType === 'MARKET' ? vScope.replace('MARKET:', '') : (sType === 'BRANCH' ? vScope.split('-')[0] : ''),
                        branchId: sType === 'BRANCH' ? vScope : '',
                        isActive: rs.isActive !== false
                    };
                });
            }

            if (isEdit) {
                const index = users.findIndex(u => u.id === selfId);
                if (index === -1) throw new Error('Không tìm thấy tài khoản.');
                const existing = users[index];
                if (existing.username === 'admin' && roleCode !== 'SUPER_ADMIN') {
                    throw new Error('Không thể hạ quyền tài khoản Quản trị viên gốc.');
                }
                if (existing.role === 'SUPER_ADMIN' && roleCode !== 'SUPER_ADMIN') {
                    const otherSuper = users.some(u => u.id !== existing.id && u.role === 'SUPER_ADMIN' && u.status === 'ACTIVE');
                    if (!otherSuper) throw new Error('Không thể thu hồi quyền của Quản trị viên toàn hệ thống cuối cùng.');
                }
                if (current && current.id === existing.id && current.role !== 'SUPER_ADMIN' && roleCode !== existing.role) {
                    throw new Error('Không thể tự thay đổi vai trò của chính mình.');
                }

                const beforeSnap = { username: existing.username, role: existing.role, scopeBranch: existing.scopeBranch, employeeCode: existing.employeeCode };
                const updated = {
                    ...existing,
                    username: existing.username === 'admin' ? 'admin' : cleanUsername,
                    fullName: cleanFullName,
                    email: cleanEmail || existing.email || '',
                    role: roleCode,
                    roleName: getRoleName(roleCode),
                    scopeBranch: validatedScope,
                    employeeCode: cleanEmpCode !== null ? cleanEmpCode : existing.employeeCode
                };
                if (normalizedRoleScopes) {
                    updated.roleScopes = normalizedRoleScopes;
                } else if (Array.isArray(existing.roleScopes)) {
                    // Giữ nguyên các quyền bổ sung hiện có, chỉ cập nhật mục đầu tiên
                    const primaryType = validatedScope === 'ALL' ? 'GLOBAL' : (validatedScope.startsWith('MARKET:') ? 'MARKET' : 'BRANCH');
                    const primaryEntry = {
                        roleCode,
                        scopeType: primaryType,
                        marketId: primaryType === 'MARKET' ? validatedScope.replace('MARKET:', '') : (primaryType === 'BRANCH' ? validatedScope.split('-')[0] : ''),
                        branchId: primaryType === 'BRANCH' ? validatedScope : '',
                        isActive: true
                    };
                    updated.roleScopes = [primaryEntry, ...existing.roleScopes.slice(1)];
                }
                if (userData.password && String(userData.password).trim()) {
                    if (String(userData.password).trim().length < 6) {
                        throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
                    }
                    updated.password = String(userData.password).trim();
                }
                users[index] = updated;
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                this.logActivity({
                    actionType: 'ACCOUNT_UPDATE',
                    actionDesc: `Cập nhật tài khoản "${updated.username}" (${updated.roleName}, phạm vi ${updated.scopeBranch})`,
                    targetType: 'ACCOUNT',
                    targetId: updated.id,
                    targetName: updated.username,
                    beforeValue: beforeSnap,
                    afterValue: { username: updated.username, role: updated.role, scopeBranch: updated.scopeBranch, employeeCode: updated.employeeCode },
                    result: 'SUCCESS'
                });
                const { password, ...safe } = updated;
                return safe;
            } else {
                const rawPass = String(userData.password || '').trim();
                if (rawPass.length < 6) {
                    throw new Error('Vui lòng nhập mật khẩu tối thiểu 6 ký tự cho tài khoản mới.');
                }
                const newId = users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1;
                const newUser = {
                    id: newId,
                    username: cleanUsername,
                    password: rawPass,
                    fullName: cleanFullName,
                    employeeCode: cleanEmpCode,
                    email: cleanEmail || `${cleanUsername}@reve.vn`,
                    role: roleCode,
                    roleName: getRoleName(roleCode),
                    scopeBranch: validatedScope,
                    status: 'ACTIVE',
                    lastLoginAt: null,
                    createdAt: new Date().toISOString()
                };
                if (normalizedRoleScopes) {
                    newUser.roleScopes = normalizedRoleScopes;
                }
                users.push(newUser);
                localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
                this.logActivity({
                    actionType: 'ACCOUNT_CREATE',
                    actionDesc: `Tạo tài khoản quản trị mới "${newUser.username}" — ${newUser.roleName} (${newUser.scopeBranch})`,
                    targetType: 'ACCOUNT',
                    targetId: newUser.id,
                    targetName: newUser.username,
                    afterValue: { username: newUser.username, role: newUser.role, scopeBranch: newUser.scopeBranch, employeeCode: newUser.employeeCode },
                    result: 'SUCCESS'
                });
                const { password, ...safe } = newUser;
                return safe;
            }
        },

        toggleAdminUserStatus: async function (userId) {
            this._assertServiceAccess('SYSTEM', 'edit');
            await simulateNetworkDelay(100);
            const users = this.ensureV2AccountsSeeded();
            const current = this.getCurrentAdmin();
            const idx = users.findIndex(u => u.id === Number(userId));
            if (idx === -1) throw new Error('Không tìm thấy tài khoản.');
            const target = users[idx];

            if (target.username === 'admin') {
                this.logActivity({
                    actionType: 'ACCOUNT_LOCK_BLOCKED',
                    actionDesc: 'Chặn khóa tài khoản Quản trị viên gốc (admin)',
                    targetType: 'ACCOUNT',
                    targetId: userId,
                    targetName: 'admin',
                    reason: 'Tài khoản quản trị gốc được bảo vệ',
                    result: 'BLOCKED'
                });
                throw new Error('Không thể khóa tài khoản Quản trị viên gốc của hệ thống.');
            }
            if (current && Number(current.id) === Number(target.id)) {
                throw new Error('Không thể tự khóa tài khoản đang đăng nhập.');
            }
            const nextStatus = target.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
            if (nextStatus === 'LOCKED' && target.role === 'SUPER_ADMIN') {
                const otherActiveSuper = users.some(u => u.id !== target.id && u.role === 'SUPER_ADMIN' && u.status === 'ACTIVE');
                if (!otherActiveSuper) {
                    this.logActivity({
                        actionType: 'ACCOUNT_LOCK_BLOCKED',
                        actionDesc: `Chặn khóa quản trị viên cuối cùng "${target.username}"`,
                        targetType: 'ACCOUNT',
                        targetId: userId,
                        targetName: target.username,
                        reason: 'Phải duy trì ít nhất một Quản trị viên toàn hệ thống đang hoạt động',
                        result: 'BLOCKED'
                    });
                    throw new Error('Không thể khóa Quản trị viên toàn hệ thống cuối cùng đang hoạt động.');
                }
            }

            const prevStatus = target.status;
            users[idx].status = nextStatus;
            localStorage.setItem(STORAGE_KEYS.ADMIN_USERS, JSON.stringify(users));
            this.logActivity({
                actionType: 'ACCOUNT_STATUS_CHANGE',
                actionDesc: `${nextStatus === 'LOCKED' ? 'Khóa' : 'Mở khóa'} tài khoản "${target.username}"`,
                targetType: 'ACCOUNT',
                targetId: userId,
                targetName: target.username,
                beforeValue: { status: prevStatus },
                afterValue: { status: nextStatus },
                result: 'SUCCESS'
            });
            const { password, ...safe } = users[idx];
            return safe;
        },

        VIEW_TO_RBAC_MODULE: {
            dashboard: 'DASHBOARD',
            orders: 'ORDERS',
            products: 'CATALOG',
            combos: 'CATALOG',
            pricing: 'PRICING',
            customers: 'CUSTOMERS',
            promotions: 'PROMOTIONS',
            loyalty: 'PROMOTIONS',
            inventory: 'INVENTORY',
            suppliers: 'SUPPLIERS',
            branches: 'BRANCHES',
            employees: 'EMPLOYEES',
            reports: 'FINANCE_BI',
            costs: 'FINANCE_BI',
            accounts: 'SYSTEM',
            'activity-logs': 'SYSTEM',
            settings: 'SYSTEM'
        },

        getEffectivePermissions: function (roleCode) {
            const current = this.getCurrentAdmin();
            const rCode = String(roleCode || current?.role || '').toUpperCase().replace(/^ROLE_/, '');
            if (!rCode) return {};
            let matrix = null;
            try { matrix = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLE_PERMISSIONS) || 'null'); } catch (e) {}
            const src = (matrix && matrix[rCode]) ? matrix[rCode] : (DEFAULT_ROLE_PERMISSIONS[rCode] || {});
            return src;
        },

        hasPermission: function (moduleOrView, action = 'view') {
            const current = this.getCurrentAdmin();
            if (!current) return false;
            const rawKey = String(moduleOrView || '');
            const modKey = this.VIEW_TO_RBAC_MODULE[rawKey] || this.VIEW_TO_RBAC_MODULE[rawKey.toLowerCase()] || rawKey.toUpperCase();
            if (action === 'delete' && PROTECTED_NO_DELETE_MODULES.includes(modKey)) return false;
            if (current.role === 'SUPER_ADMIN') return true;
            const perms = this.getEffectivePermissions(current.role);
            return Boolean(perms[modKey] && perms[modKey][action]);
        },

        _assertServiceAccess: function (moduleKey, action = 'view') {
            const current = this.getCurrentAdmin();
            if (!current) return true; // Node unit tests without active browser session
            if (!this.hasPermission(moduleKey, action)) {
                throw new Error(`403 Forbidden: Tài khoản không có quyền [${action}] trên phân hệ ${moduleKey}.`);
            }
            return true;
        },

        _enforceScope: function (scope = {}) {
            const constraint = this.getUserScopeConstraint();
            if (constraint.scopeType === 'BRANCH' && constraint.branchCode) {
                if (scope.branchCode && scope.branchCode !== 'all' && scope.branchCode !== 'ALL' && scope.branchCode !== constraint.branchCode) {
                    throw new Error(`403 Forbidden: Không được phép truy cập dữ liệu chi nhánh ${scope.branchCode}.`);
                }
                return { ...scope, marketId: constraint.marketCode, branchCode: constraint.branchCode };
            }
            if (constraint.scopeType === 'MARKET' && constraint.marketCode) {
                if (scope.marketId && scope.marketId !== 'all' && scope.marketId !== 'ALL' && scope.marketId !== constraint.marketCode) {
                    throw new Error(`403 Forbidden: Không được phép truy cập dữ liệu thị trường ${scope.marketId}.`);
                }
                return { ...scope, marketId: constraint.marketCode };
            }
            return scope;
        },

        canAccessRoute: function (viewId) {
            return this.hasPermission(viewId, 'view');
        },

        getUserScopeConstraint: function () {
            const current = this.getCurrentAdmin();
            if (!current) return { scopeType: 'NONE', marketCode: null, branchCode: null };
            // Ưu tiên grant đang hoạt động từ ReveAdminAccess nếu có
            try {
                if (typeof sessionStorage !== 'undefined') {
                    const activeGrant = JSON.parse(sessionStorage.getItem('reve_admin_active_grant_v1') || 'null');
                    if (activeGrant && activeGrant.grantId) {
                        const parts = String(activeGrant.grantId).split(':');
                        const gType = parts[1];
                        const gMarket = parts[2];
                        const gBranch = parts[3];
                        if (gType === 'BRANCH' && gBranch) {
                            return { scopeType: 'BRANCH', marketCode: gMarket || gBranch.split('-')[0], branchCode: gBranch };
                        }
                        if (gType === 'MARKET' && gMarket) {
                            return { scopeType: 'MARKET', marketCode: gMarket, branchCode: 'all' };
                        }
                        if (gType === 'GLOBAL') {
                            return { scopeType: 'ALL', marketCode: 'all', branchCode: 'all' };
                        }
                    }
                }
            } catch (e) {}
            const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
            const fullUser = users.find(u => u.username === current.username) || current;
            const bScope = fullUser.scopeBranch || fullUser.branchScope || 'ALL';
            if (fullUser.role === 'SUPER_ADMIN' || fullUser.role === 'OPS_MANAGER' || bScope === 'ALL') {
                return { scopeType: 'ALL', marketCode: 'all', branchCode: 'all' };
            }
            if (bScope && bScope !== 'ALL') {
                const mkt = fullUser.scopeMarket || String(bScope).split('-')[0] || 'all';
                return { scopeType: 'BRANCH', marketCode: mkt, branchCode: bScope };
            }
            return { scopeType: 'ALL', marketCode: 'all', branchCode: 'all' };
        },

        handleApiAuthResponse: function (status) {
            if (Number(status) === 401) {
                localStorage.removeItem(STORAGE_KEYS.CURRENT_ADMIN);
                if (typeof window !== 'undefined' && window.location) {
                    window.location.href = '/admin/login.html?reason=session_expired';
                }
                throw new Error('Phiên đăng nhập đã hết hạn (401 Unauthorized).');
            }
            if (Number(status) === 403) {
                throw new Error('Bạn không có quyền thực hiện yêu cầu này (403 Forbidden).');
            }
            return true;
        },

        getAdminRolesAndMatrix: async function () {
            await simulateNetworkDelay(60);
            let matrix = JSON.parse(localStorage.getItem(STORAGE_KEYS.ROLE_PERMISSIONS) || 'null');
            let dirty = false;
            if (!matrix || !matrix.SUPER_ADMIN) {
                matrix = JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS));
                dirty = true;
            } else {
                if (!matrix.ACCOUNTANT) {
                    matrix.ACCOUNTANT = JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS.ACCOUNTANT));
                    dirty = true;
                }
                PROTECTED_NO_DELETE_MODULES.forEach(mKey => {
                    if (matrix.SUPER_ADMIN && matrix.SUPER_ADMIN[mKey] && matrix.SUPER_ADMIN[mKey].delete) {
                        matrix.SUPER_ADMIN[mKey].delete = false;
                        dirty = true;
                    }
                });
            }
            if (dirty) {
                localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(matrix));
            }
            return {
                roles: V2_ROLES_CATALOG,
                modules: RBAC_MODULES,
                matrix
            };
        },

        PROTECTED_NO_DELETE_MODULES: ['ORDERS', 'FINANCE_BI', 'SYSTEM', 'CUSTOMERS', 'INVENTORY'],

        updateRolePermission: async function (roleCode, moduleKey, actionKey, allowed) {
            return this.updateRolePermissionsBatch(roleCode, [{ moduleKey, actionKey, allowed }]);
        },

        updateRolePermissionsBatch: async function (roleCode, changes = []) {
            this._assertServiceAccess('SYSTEM', 'edit');
            await simulateNetworkDelay(60);
            if (roleCode === 'SUPER_ADMIN') {
                throw new Error('Không thể thay đổi quyền của Quản trị viên toàn hệ thống.');
            }
            if (!Array.isArray(changes) || changes.length === 0) {
                throw new Error('Không có thay đổi phân quyền nào để lưu.');
            }
            const { matrix } = await this.getAdminRolesAndMatrix();
            const nextMatrix = JSON.parse(JSON.stringify(matrix));
            if (!nextMatrix[roleCode]) nextMatrix[roleCode] = {};

            const appliedSummary = [];
            const beforeSnap = {};
            const afterSnap = {};

            for (const ch of changes) {
                const { moduleKey, actionKey, allowed } = ch;
                if (actionKey === 'delete' && Boolean(allowed) && this.PROTECTED_NO_DELETE_MODULES.includes(moduleKey)) {
                    throw new Error(`Không được phép cấp quyền xóa dữ liệu lịch sử hoặc hệ thống ở phân hệ ${moduleKey}.`);
                }
                if (!nextMatrix[roleCode][moduleKey]) {
                    nextMatrix[roleCode][moduleKey] = { view: false, create: false, edit: false, delete: false, export: false };
                }
                const keyPath = `${moduleKey}.${actionKey}`;
                beforeSnap[keyPath] = Boolean(nextMatrix[roleCode][moduleKey][actionKey]);
                nextMatrix[roleCode][moduleKey][actionKey] = Boolean(allowed);
                afterSnap[keyPath] = Boolean(allowed);
                appliedSummary.push(`${moduleKey}.${actionKey}: ${allowed ? 'Cho phép' : 'Thu hồi'}`);
            }

            localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(nextMatrix));
            this.logActivity({
                actionType: 'RBAC_PERMISSION_UPDATE',
                actionDesc: `Cập nhật ${appliedSummary.length} quyền cho vai trò ${formatRoleName(roleCode)}: ${appliedSummary.slice(0, 4).join(', ')}${appliedSummary.length > 4 ? '...' : ''}`,
                targetType: 'ACCOUNT',
                targetId: roleCode,
                targetName: formatRoleName(roleCode),
                beforeValue: beforeSnap,
                afterValue: afterSnap,
                result: 'SUCCESS'
            });
            return nextMatrix[roleCode];
        },

        exportRbacExcel: async function (filters = {}) {
            this._assertServiceAccess('SYSTEM', 'export');
            await simulateNetworkDelay(120);
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const { roles, modules, matrix } = await this.getAdminRolesAndMatrix();
            const users = await this.getAdminUsers(filters);

            const now = new Date();
            const pad2 = n => String(n).padStart(2, '0');
            const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const exportedAtStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const sanitizeCell = (v) => {
                const s = v === null || v === undefined ? '' : String(v);
                return /^[=+\-@]/.test(s) ? `'${s}` : s;
            };
            const metaLine = `Phạm vi: ${filters.scopeBranch || 'Toàn chuỗi'} | Vai trò lọc: ${filters.role || 'Tất cả'} | Người xuất: ${exporterName} | Thời gian xuất: ${exportedAtStr}`;

            const wb = new ExcelJS.Workbook();
            wb.creator = 'Rêve Café & Tea Admin';
            wb.created = now;

            const sh1 = this._initReveExcelSheet(
                wb,
                'Tài khoản quản trị',
                'DANH SÁCH TÀI KHOẢN & PHẠM VI TRUY CẬP',
                metaLine,
                ['STT', 'Tên đăng nhập', 'Mã nhân viên', 'Họ và tên', 'Email công vụ', 'Vai trò', 'Phạm vi dữ liệu', 'Đăng nhập cuối', 'Trạng thái']
            );
            users.forEach((u, idx) => {
                const lastLogin = u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('vi-VN') : 'Chưa đăng nhập';
                const scopeText = (!u.scopeBranch || u.scopeBranch === 'ALL') ? 'Toàn chuỗi' : u.scopeBranch;
                sh1.addRow([
                    idx + 1,
                    sanitizeCell(u.username),
                    sanitizeCell(u.employeeCode || '—'),
                    sanitizeCell(u.fullName),
                    sanitizeCell(u.email || '—'),
                    sanitizeCell(formatRoleName(u.role)),
                    sanitizeCell(scopeText),
                    lastLogin,
                    u.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khóa'
                ]);
            });
            this._finalizeReveExcelSheet(sh1, { minWidths: { 1: 6, 2: 18, 3: 14, 4: 24, 5: 24, 6: 26, 7: 18, 8: 20, 9: 14 } });

            const sh2 = this._initReveExcelSheet(
                wb,
                'Ma trận phân quyền',
                'MA TRẬN PHÂN QUYỀN HIỆU LỰC (7 VAI TRÒ)',
                metaLine,
                ['STT', 'Vai trò', 'Nhóm quyền hệ thống', 'Xem', 'Thêm', 'Chỉnh sửa', 'Xóa', 'Xuất Excel']
            );
            let rIdx = 1;
            roles.forEach(r => {
                modules.forEach(m => {
                    const p = (matrix[r.code] && matrix[r.code][m.key]) || {};
                    sh2.addRow([
                        rIdx++,
                        formatRoleName(r.code),
                        m.label,
                        p.view ? 'Có' : 'Không',
                        p.create ? 'Có' : 'Không',
                        p.edit ? 'Có' : 'Không',
                        p.delete ? 'Có' : 'Không',
                        p.export ? 'Có' : 'Không'
                    ]);
                });
            });
            this._finalizeReveExcelSheet(sh2, { minWidths: { 1: 6, 2: 26, 3: 36, 4: 10, 5: 10, 6: 12, 7: 10, 8: 12 } });

            const fileName = `REVE_TaiKhoan_PhanQuyen_${stamp}.xlsx`;
            const buf = await wb.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
                const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            this.logActivity({
                actionType: 'EXPORT_RBAC_EXCEL',
                actionDesc: `Xuất file danh sách tài khoản và ma trận phân quyền (${users.length} tài khoản)`,
                targetType: 'ACCOUNT',
                targetName: fileName,
                result: 'TRIGGERED_DOWNLOAD'
            });
            return { success: true, fileName, workbookSheets: 2 };
        },

        _filterAuditLogsList: function (rawLogs, filters = {}) {
            let logs = [...(rawLogs || [])];
            // Sắp xếp mới nhất trước ổn định
            logs.sort((a, b) => {
                const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
                const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
                if (tb !== ta) return tb - ta;
                return String(b.id || '').localeCompare(String(a.id || ''));
            });
            if (filters.search && filters.search.trim()) {
                const q = filters.search.toLowerCase().trim();
                logs = logs.filter(l =>
                    (l.username || '').toLowerCase().includes(q) ||
                    (l.fullName || '').toLowerCase().includes(q) ||
                    (l.targetName || '').toLowerCase().includes(q) ||
                    (l.actionDesc || l.detail || '').toLowerCase().includes(q)
                );
            }
            if (filters.targetType && filters.targetType !== 'ALL') {
                logs = logs.filter(l => (l.targetType || 'SYSTEM') === filters.targetType);
            }
            if (filters.actor && filters.actor !== 'ALL') {
                logs = logs.filter(l => (l.username || '') === filters.actor);
            }
            if (filters.dateFrom) {
                const fromTs = new Date(`${filters.dateFrom}T00:00:00`).getTime();
                logs = logs.filter(l => !l.timestamp || new Date(l.timestamp).getTime() >= fromTs);
            }
            if (filters.dateTo) {
                const toTs = new Date(`${filters.dateTo}T23:59:59.999`).getTime();
                logs = logs.filter(l => !l.timestamp || new Date(l.timestamp).getTime() <= toTs);
            }
            if (filters.result && filters.result !== 'ALL') {
                if (filters.result === 'SUCCESS_GROUP') {
                    logs = logs.filter(l => ['SUCCESS', 'PAYMENT_CONFIRMED', 'TRIGGERED_DOWNLOAD', 'INITIATED'].includes(l.result));
                } else if (filters.result === 'BLOCKED_GROUP') {
                    logs = logs.filter(l => ['BLOCKED', 'DENIED_PERMISSION', 'FAILED'].includes(l.result));
                } else {
                    logs = logs.filter(l => l.result === filters.result);
                }
            }
            return logs;
        },

        getAuditLogsFiltered: async function (filters = {}) {
            this._assertServiceAccess('SYSTEM', 'view');
            await simulateNetworkDelay(80);
            let logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
            const baselineLogs = [
                { id: 'AUD-001', timestamp: '2026-11-30T08:15:12+07:00', username: 'admin', fullName: 'Nguyễn Hoàng Long', role: 'SUPER_ADMIN', targetType: 'SYSTEM', targetName: 'Cấu hình VAT 8%', actionDesc: 'Khởi tạo thông số hệ thống chuẩn', result: 'SUCCESS' },
                { id: 'AUD-002', timestamp: '2026-11-30T08:42:05+07:00', username: 'lan.tran', fullName: 'Trần Thị Mai Lan', role: 'OPS_MANAGER', targetType: 'PRICING', targetName: 'PB-MKT-HN', actionDesc: 'Đối soát bảng giá thị trường Hà Nội', result: 'SUCCESS' },
                { id: 'AUD-003', timestamp: '2026-11-30T09:05:30+07:00', username: 'khoi.vu', fullName: 'Vũ Minh Khôi', role: 'STORE_MANAGER', targetType: 'INVENTORY', targetName: 'HCM-01', actionDesc: 'Xác nhận nhập lô nguyên liệu cà phê Arabica', result: 'SUCCESS' },
                { id: 'AUD-004', timestamp: '2026-11-30T09:22:18+07:00', username: 'my.pham', fullName: 'Phạm Thị Thảo My', role: 'ACCOUNTANT', targetType: 'PRODUCT', targetName: 'Phin Sữa Đá', actionDesc: 'Từ chối xóa sản phẩm đã phát sinh đơn hàng', result: 'DENIED_PERMISSION' },
                { id: 'AUD-005', timestamp: '2026-11-30T09:40:00+07:00', username: 'linh.duong', fullName: 'Dương Ngọc Linh', role: 'STORE_MANAGER', targetType: 'REPORT', targetName: 'HN-02', actionDesc: 'Xuất báo cáo doanh thu chi nhánh Tràng Tiền', result: 'TRIGGERED_DOWNLOAD' }
            ];
            if (!logs.some(l => l.id === 'AUD-001')) {
                logs = [...logs, ...baselineLogs];
                localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
            }

            const actors = [];
            const seenActors = new Set();
            logs.forEach(l => {
                if (l.username && !seenActors.has(l.username)) {
                    seenActors.add(l.username);
                    actors.push({ username: l.username, fullName: l.fullName || l.username });
                }
            });

            const totalAll = logs.length;
            const successCount = logs.filter(l => ['SUCCESS', 'PAYMENT_CONFIRMED', 'TRIGGERED_DOWNLOAD', 'INITIATED'].includes(l.result)).length;
            const blockedCount = logs.filter(l => ['BLOCKED', 'DENIED_PERMISSION', 'FAILED'].includes(l.result)).length;
            const otherCount = totalAll - successCount - blockedCount;
            const securityFinanceCount = logs.filter(l => ['ACCOUNT', 'SETTINGS', 'FINANCE', 'PRICING', 'SYSTEM'].includes(l.targetType)).length;

            const filtered = this._filterAuditLogsList(logs, filters);
            const page = Math.max(1, Number(filters.page) || 1);
            const pageSize = Math.max(1, Number(filters.pageSize) || 10);
            const total = filtered.length;
            const totalPages = Math.max(1, Math.ceil(total / pageSize));
            const safePage = Math.min(page, totalPages);
            const sliced = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
            return {
                data: sliced,
                total,
                page: safePage,
                pageSize,
                totalPages,
                actors,
                kpis: { totalAll, successCount, blockedCount, otherCount, securityFinanceCount }
            };
        },

        exportAuditLogsExcel: async function (filters = {}) {
            this._assertServiceAccess('SYSTEM', 'export');
            await simulateNetworkDelay(100);
            if (typeof ExcelJS === 'undefined') throw new Error('Thư viện ExcelJS chưa được tải.');
            const rawLogs = JSON.parse(localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS) || '[]');
            const logs = this._filterAuditLogsList(rawLogs, filters);

            const now = new Date();
            const pad2 = n => String(n).padStart(2, '0');
            const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
            const currentAdmin = this.getCurrentAdmin() || { fullName: 'Quản trị viên' };
            const exporterName = currentAdmin.fullName || currentAdmin.username || 'Quản trị viên';
            const exportedAtStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
            const sanitizeCell = (v) => {
                const s = v === null || v === undefined ? '' : String(v);
                return /^[=+\-@]/.test(s) ? `'${s}` : s;
            };
            const metaLine = `Phân hệ: ${filters.targetType || 'Tất cả'} | Kết quả: ${filters.result || 'Tất cả'} | Người xuất: ${exporterName} | Thời gian xuất: ${exportedAtStr}`;

            const wb = new ExcelJS.Workbook();
            wb.creator = 'Rêve Café & Tea Admin';
            wb.created = now;
            const sh = this._initReveExcelSheet(
                wb,
                'Nhật ký hoạt động',
                'NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG THEO BỘ LỌC',
                metaLine,
                ['STT', 'Mã sự kiện', 'Thời điểm', 'Tài khoản', 'Họ tên', 'Vai trò', 'Phân hệ', 'Đối tượng', 'Hành động', 'Kết quả']
            );
            logs.forEach((l, idx) => {
                sh.addRow([
                    idx + 1,
                    sanitizeCell(l.id || ''),
                    l.timestampVN || l.timestamp || '',
                    sanitizeCell(l.username || ''),
                    sanitizeCell(l.fullName || ''),
                    sanitizeCell(formatRoleName(l.role)),
                    sanitizeCell(l.targetType || 'SYSTEM'),
                    sanitizeCell(l.targetName || '--'),
                    sanitizeCell(l.actionDesc || l.detail || ''),
                    sanitizeCell(l.result || '')
                ]);
            });
            this._finalizeReveExcelSheet(sh, { minWidths: { 1: 6, 2: 20, 3: 20, 4: 16, 5: 22, 6: 24, 7: 14, 8: 22, 9: 42, 10: 18 } });

            const fileName = `REVE_NhatKyHoatDong_${stamp}.xlsx`;
            const buf = await wb.xlsx.writeBuffer();
            if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
                const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }
            return { success: true, fileName, rowCount: logs.length };
        },

        // Xuất các hằng số & hàm chuẩn hóa phụ trợ (FE-05A)
        STATUS_MAP,
        ORDER_STATUSES,
        PAYMENT_STATUS_MAP,
        normalizeOrderStatus,
        normalizePaymentMethod,
        normalizePaymentStatus,
        formatRoleName
    };

    // Các hàm phụ trợ nội bộ
    function simulateNetworkDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function safeSetStorage(key, data) {
        try {
            const raw = typeof data === 'string' ? data : JSON.stringify(data);
            localStorage.setItem(key, raw);
        } catch (err) {
            if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
                throw new Error('Dung lượng lưu trữ trình duyệt đã đầy (có thể do ảnh tải lên quá nặng). Vui lòng dùng ảnh nhẹ hơn hoặc nhập đường dẫn URL.');
            }
            throw new Error('Không thể lưu dữ liệu vào bộ nhớ trình duyệt: ' + (err?.message || 'Lỗi lưu trữ'));
        }
    }

    function readVerifiedArray(storageKey, options = {}) {
        const label = options.label || storageKey;
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw === null) {
                if (Array.isArray(options.fallbackArray)) {
                    return { verified: true, data: options.fallbackArray };
                }
                if (options.allowMissingKey) {
                    return { verified: true, data: [] };
                }
                return { verified: false, error: `Thiếu dữ liệu "${label}" (${storageKey}).` };
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return { verified: false, error: `Dữ liệu "${label}" không đúng cấu trúc danh sách.` };
            }
            return { verified: true, data: parsed };
        } catch (e) {
            return { verified: false, error: `Không thể đọc dữ liệu "${label}": ${e?.message || 'Lỗi định dạng'}.` };
        }
    }

    function checkCatalogDeletePermission(currentAdmin) {
        if (!currentAdmin || !currentAdmin.role) {
            return {
                allowed: false,
                reason: 'Chưa xác định được tài khoản quản trị đang đăng nhập. Không thể thực hiện thao tác xóa.'
            };
        }
        const roleUpper = String(currentAdmin.role).toUpperCase();
        if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'ROLE_SUPER_ADMIN') {
            return { allowed: true };
        }
        return {
            allowed: false,
            reason: `Tài khoản "${currentAdmin.fullName || currentAdmin.username}" (${formatRoleName(currentAdmin.role)}) không có quyền xóa dữ liệu. Chỉ Quản trị viên cấp cao mới được phép xóa vĩnh viễn.`
        };
    }

    function getProductUnitByCategory(category) {
        if (!category) return 'phần';
        const c = String(category).toLowerCase();
        if (c === 'ca-phe' || c === 'tra') return 'ly';
        if (c === 'banh-ngot') return 'cái';
        if (c === 'ca-phe-dong-goi') return 'gói';
        if (c === 'bot-matcha') return 'hộp';
        if (c === 'phu-kien-reve') return 'chiếc';
        return 'phần';
    }

    function getCategoryName(categoryKey) {
        try {
            const cats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
            const found = Array.isArray(cats) ? cats.find(c => c.slug === categoryKey || String(c.id) === String(categoryKey)) : null;
            if (found && found.name) return found.name;
        } catch (e) { }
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
        return formatRoleName(roleCode);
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

    // =========================================================================
    // TÍCH HỢP BACKEND SPRING BOOT 3 (/api/admin/*)
    // =========================================================================
    function getAdminJwtToken() {
        return window.ReveSession.getToken('ADMIN');
    }

    let adminApiClient;
    async function adminBackendFetch(path, options = {}) {
        const stamp = window.ReveSession.capture('ADMIN');
        try {
            return await window.ReveAuth.request('ADMIN', path, options);
        } catch (error) {
            if (error.status === 401 && stamp.token && !path.endsWith('/login')
                && window.ReveSession.isCurrent('ADMIN', stamp)) ReveAdminAPI.handleApiAuthResponse(401);
            throw error;
        }
    }

    const _qs = (obj) => {
        const p = new URLSearchParams();
        Object.entries(obj || {}).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '' && v !== 'ALL') p.append(k, String(v));
        });
        const s = p.toString();
        return s ? '?' + s : '';
    };

    ReveAdminAPI.login = async function (username, password) {
        if (window.ReveSession.mode === 'DEMO') {
            const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_USERS) || '[]');
            const fixture = users.find(u => u.username === username.trim() && u.password === password && u.status === 'ACTIVE');
            if (!fixture) throw new Error('ACCOUNT_UNAVAILABLE');
            return window.ReveAuth.demoSession('ADMIN', fixture);
        }
        return window.ReveAuth.loginAdmin(username.trim(), password);
    };
    ReveAdminAPI.getCurrentAdmin = function () { return window.ReveSession.getSession('ADMIN'); };
    ReveAdminAPI.getCurrentAdminProfile = async function () {
        return window.ReveSession.mode === 'DEMO' ? this.getCurrentAdmin() : window.ReveAuth.adminProfile();
    };
    ReveAdminAPI.requireAuth = async function (allowedRoles = []) {
        try {
            const account = await this.getCurrentAdminProfile();
            if (!account || allowedRoles.length && !allowedRoles.includes(account.role)) throw new Error('AUTH_REQUIRED');
            return account;
        } catch (_) { window.location.replace('/admin/login.html'); return null; }
    };
    ReveAdminAPI.logout = function () {
        const result = window.ReveAuth.logout('ADMIN');
        window.location.href = '/admin/login.html';
        return result;
    };
    ReveAdminAPI.handleApiAuthResponse = function (status) {
        if (Number(status) === 401) {
            window.ReveSession.clearSession('ADMIN');
            window.location.replace('/admin/login.html?reason=session_expired');
        }
        return Number(status) !== 401;
    };
    ReveAdminAPI.getVerifiedAuthContext = async function () {
        const account = await this.getCurrentAdminProfile();
        if (!account || !account.serverVerified) throw new Error('AUTH_REQUIRED');
        return account;
    };

    const demoHasPermission = ReveAdminAPI.hasPermission;
    const demoEffectivePermissions = ReveAdminAPI.getEffectivePermissions;
    const demoScopeConstraint = ReveAdminAPI.getUserScopeConstraint;
    ReveAdminAPI.getEffectivePermissions = function (roleCode) {
        if (window.ReveSession.mode === 'DEMO') return demoEffectivePermissions.call(this, roleCode);
        const current = this.getCurrentAdmin();
        if (!current?.serverVerified || roleCode && roleCode !== current.role) return {};
        const result = {};
        for (const code of current.permissions) {
            const match = /^([A-Z_]+)\.(VIEW|CREATE|EDIT|DELETE|EXPORT)$/.exec(code);
            if (match) {result[match[1]] ||= {};result[match[1]][match[2].toLowerCase()] = true;}
        }
        return result;
    };
    ReveAdminAPI.hasPermission = function (moduleOrView, action = 'view') {
        if (window.ReveSession.mode === 'DEMO') return demoHasPermission.call(this, moduleOrView, action);
        const current = this.getCurrentAdmin();
        const access = window.ReveAdminAccess;
        if (!current?.serverVerified || !access) return false;
        const moduleKey = this.VIEW_TO_RBAC_MODULE[moduleOrView] || String(moduleOrView).toUpperCase();
        return access.can(access.contextFor(current, {}), moduleKey, action);
    };
    ReveAdminAPI._assertServiceAccess = function (moduleKey, action = 'view') {
        if (!this.hasPermission(moduleKey, action)) throw new Error('AUTH_REQUIRED_OR_FORBIDDEN');
        return true;
    };
    ReveAdminAPI.getUserScopeConstraint = function () {
        if (window.ReveSession.mode === 'DEMO') return demoScopeConstraint.call(this);
        const current = this.getCurrentAdmin();
        if (!current?.serverVerified) return {scopeType:'NONE',marketCode:null,branchCode:null};
        return {scopeType:current.scopeType === 'GLOBAL' ? 'ALL' : current.scopeType,
            marketCode:current.marketCode || 'all',branchCode:current.branchCode || 'all'};
    };

    function toBackendOrderStatus(status) {
        if (!status || String(status).toLowerCase() === 'all') return undefined;
        const map = {
            'Chờ xác nhận': 'PENDING_CONFIRM',
            'Đang xử lý': 'PENDING_CONFIRM',
            'Đã xác nhận': 'CONFIRMED',
            'Đang chuẩn bị': 'PREPARING',
            'Đang giao hàng': 'SHIPPING',
            'Đang giao': 'SHIPPING',
            'Hoàn tất': 'COMPLETED',
            'Hoàn thành': 'COMPLETED',
            'Đã hủy': 'CANCELLED'
        };
        return map[status] || String(status).trim().toUpperCase();
    }

    function normalizeBackendOrder(o) {
        if (!o || typeof o !== 'object') return o;
        const branchCode = o.branchCode || o.branch_code || '';
        const marketCode = o.marketCode || o.market_code || (branchCode.includes('-') ? branchCode.split('-')[0] : '');
        const rawStatus = o.status || o.order_status || 'PENDING';
        const rawPayStatus = o.paymentStatus || o.payment_status || 'UNPAID';
        const noteText = String(o.orderNote || o.order_note || '');
        const isVietQrOrder = /VIETQR|QR|CHUYỂN KHOẢN/i.test(String(o.paymentMethod || o.payment_method || '') + ' ' + noteText)
            || String(rawPayStatus).toUpperCase() === 'PENDING';
        const rawPayMethod = o.paymentMethod || o.payment_method || (isVietQrOrder ? 'VIETQR' : 'COD');
        const effectivePayStatus = (isVietQrOrder && String(rawPayStatus).toUpperCase() === 'UNPAID' && normalizeOrderStatus(rawStatus) !== 'Đã hủy')
            ? 'Chờ xác nhận thanh toán'
            : rawPayStatus;
        const items = Array.isArray(o.items) ? o.items.map(it => Object.assign({}, it, {
            name: it.name || it.product_name_snapshot || 'Món Rêve',
            size: it.size || it.variant_label_snapshot || '',
            sugar: it.sugar || it.sugar_level || '',
            ice: it.ice || it.ice_level || '',
            temp: it.temp || it.serving_temp || '',
            quantity: Number(it.quantity || 1),
            unitPrice: it.unitPrice !== undefined ? it.unitPrice : Number(it.unit_price || 0),
            totalPrice: it.totalPrice !== undefined ? it.totalPrice : Number(it.total_price || 0),
            note: it.note || ''
        })) : [];
        const timeline = Array.isArray(o.timeline) ? o.timeline : (Array.isArray(o.statusHistory) ? o.statusHistory.map(h => ({
            time: h.changed_at,
            action: `${h.from_status ? normalizeOrderStatus(h.from_status) + ' → ' : ''}${normalizeOrderStatus(h.to_status)}`,
            user: 'Hệ thống / Nhân viên',
            note: h.reason || ''
        })) : []);
        return Object.assign({}, o, {
            orderCode: o.orderCode || o.order_code || '',
            branchCode,
            branchName: o.branchName || o.branch_name || branchCode,
            marketCode,
            marketId: o.marketId || marketCode,
            customerName: o.customerName || o.customer_name_snapshot || 'Khách vãng lai',
            customerPhone: o.customerPhone || o.customer_phone_snapshot || '',
            customerEmail: o.customerEmail || o.customer_email_snapshot || '',
            shippingAddress: o.shippingAddress || o.shipping_street_address || o.branch_name || 'Nhận tại cửa hàng',
            orderNote: o.orderNote || o.order_note || '',
            status: normalizeOrderStatus(rawStatus),
            paymentStatus: effectivePayStatus,
            paymentMethod: rawPayMethod,
            totalPayment: o.totalPayment !== undefined ? o.totalPayment : Number(o.total_amount || 0),
            subtotal: o.subtotal !== undefined ? o.subtotal : Number(o.subtotal_amount || 0),
            shippingFee: o.shippingFee !== undefined ? o.shippingFee : Number(o.shipping_fee || 0),
            discountAmount: o.discountAmount !== undefined ? o.discountAmount : Number(o.discount_amount || 0),
            createdAt: o.createdAt || o.created_at || '',
            items,
            timeline
        });
    }

    ReveAdminAPI.getOrders = async function (filters = {}) {
        const marketParam = filters.marketCode || filters.market;
        const branchParam = filters.branchCode || filters.branch;
        const pageData = await adminBackendFetch('/api/admin/orders' + _qs({
            page: filters.page || 0,
            size: filters.size || 100,
            status: toBackendOrderStatus(filters.status),
            marketCode: marketParam && marketParam !== 'all' ? marketParam : undefined,
            branchCode: branchParam && branchParam !== 'all' ? branchParam : undefined,
            from: filters.from || filters.fromDate,
            to: filters.to || filters.toDate,
            q: filters.q || filters.search
        }));
        const items = pageData.items || pageData;
        let list = Array.isArray(items) ? items.map(normalizeBackendOrder) : [];
        if (filters.paymentMethod && filters.paymentMethod !== 'all') {
            list = list.filter(o => normalizePaymentMethod(o.paymentMethod) === normalizePaymentMethod(filters.paymentMethod));
        }
        if (filters.paymentStatus && filters.paymentStatus !== 'all') {
            list = list.filter(o => normalizePaymentStatus(o.paymentStatus, o.paymentMethod, o.status) === filters.paymentStatus);
        }
        return list;
    };

    ReveAdminAPI.getOrderById = async function (orderCodeOrId) {
        const raw = await adminBackendFetch('/api/admin/orders/' + encodeURIComponent(orderCodeOrId));
        return normalizeBackendOrder(raw);
    };

    ReveAdminAPI.updateOrderStatus = async function (orderId, newStatus, adminNote = '') {
        return adminBackendFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/status', {
            method: 'PATCH',
            body: JSON.stringify({ status: toBackendOrderStatus(newStatus) || newStatus, note: adminNote })
        });
    };

    ReveAdminAPI.cancelOrder = async function (orderId, cancelReason) {
        return adminBackendFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/status', {
            method: 'PATCH',
            body: JSON.stringify({ status: 'CANCELLED', note: cancelReason })
        });
    };

    ReveAdminAPI.confirmOrderPayment = async function (orderId, noteOrPayload = '') {
        let amount = null;
        let paymentMethod = 'BANK_TRANSFER';
        let note = '';
        if (noteOrPayload && typeof noteOrPayload === 'object') {
            amount = noteOrPayload.amount ?? null;
            paymentMethod = noteOrPayload.paymentMethod || paymentMethod;
            note = noteOrPayload.note || '';
        } else {
            note = String(noteOrPayload || '');
        }
        if (amount === null || amount === undefined) {
            const ord = await ReveAdminAPI.getOrderById(orderId);
            amount = Number(ord.totalPayment || ord.total_amount || 0);
            if (ord.paymentMethod) paymentMethod = ord.paymentMethod;
        }
        return adminBackendFetch('/api/admin/orders/' + encodeURIComponent(orderId) + '/payment', {
            method: 'POST',
            body: JSON.stringify({ amount, paymentMethod, note })
        });
    };

    ReveAdminAPI.switchRole = async function (roleScopeId) {
        if (!window.ReveAuth || typeof window.ReveAuth.switchAdminRole !== 'function') {
            throw new Error('ACTIVE_GRANT_API_UNAVAILABLE');
        }
        const res = await window.ReveAuth.switchAdminRole(roleScopeId);
        _integratedBranchesCache = null;
        _integratedPricingItemsCache = [];
        return res;
    };

    function isIntegratedMode() {
        return typeof window === 'undefined' || !window.ReveSession || window.ReveSession.mode !== 'DEMO';
    }

    let _integratedBranchesCache = null;
    let _integratedPricingItemsCache = [];
    const _origGetBranches = ReveAdminAPI.getBranches ? ReveAdminAPI.getBranches.bind(ReveAdminAPI) : null;
    const _origGetBranchesSync = ReveAdminAPI.getBranchesSync ? ReveAdminAPI.getBranchesSync.bind(ReveAdminAPI) : null;
    const _origSaveBranch = ReveAdminAPI.saveBranch ? ReveAdminAPI.saveBranch.bind(ReveAdminAPI) : null;
    const _origToggleBranchStatus = ReveAdminAPI.toggleBranchStatus ? ReveAdminAPI.toggleBranchStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getBranchesSync = function () {
        if (isIntegratedMode()) return Array.isArray(_integratedBranchesCache) ? _integratedBranchesCache : [];
        return _origGetBranchesSync ? _origGetBranchesSync() : [];
    };

    ReveAdminAPI.getBranches = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetBranches) return _origGetBranches(filters);
        const rows = await adminBackendFetch('/api/admin/branches' + _qs({
            marketCode: filters.market && filters.market !== 'all' ? filters.market : undefined
        }));
        const all = (Array.isArray(rows) ? rows : []).map(b => ({
            id: b.id,
            code: b.code,
            name: b.name,
            marketId: b.market_id,
            marketCode: b.market_code,
            marketName: b.market_name,
            phone: b.phone || '',
            streetAddress: b.street_address || '',
            address: b.street_address || '',
            status: b.status || 'ACTIVE'
        }));
        _integratedBranchesCache = all;
        let filtered = all;
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            filtered = filtered.filter(b => String(b.status).toUpperCase() === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            filtered = filtered.filter(b => (b.name || '').toLowerCase().includes(q) || (b.code || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const limit = Math.max(1, Number(filters.limit || 20));
        const start = (page - 1) * limit;
        const marketSet = new Set(all.map(b => b.marketCode).filter(Boolean));
        return {
            branches: filtered.slice(start, start + limit),
            total: filtered.length,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
            kpis: {
                total: all.length,
                active: all.filter(b => b.status === 'ACTIVE').length,
                markets: marketSet.size,
                totalStaff: 0
            }
        };
    };

    ReveAdminAPI.saveBranch = async function (payload) {
        if (!isIntegratedMode() && _origSaveBranch) return _origSaveBranch(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/branches/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    phone: payload.phone,
                    streetAddress: payload.streetAddress || payload.address
                })
            });
        }
        return adminBackendFetch('/api/admin/branches', {
            method: 'POST',
            body: JSON.stringify({
                marketId: Number(payload.marketId),
                code: payload.code,
                name: payload.name,
                phone: payload.phone,
                streetAddress: payload.streetAddress || payload.address || ''
            })
        });
    };

    ReveAdminAPI.toggleBranchStatus = async function (id, nextStatus) {
        if (!isIntegratedMode() && _origToggleBranchStatus) return _origToggleBranchStatus(id, nextStatus);
        return adminBackendFetch('/api/admin/branches/' + encodeURIComponent(id) + '/status', {
            method: 'PATCH',
            body: JSON.stringify(nextStatus ? { status: nextStatus } : {})
        });
    };

    // Catalog: Categories, Products, Toppings, Combos
    const _origGetCategories = ReveAdminAPI.getCategories ? ReveAdminAPI.getCategories.bind(ReveAdminAPI) : null;
    const _origSaveCategory = ReveAdminAPI.saveCategory ? ReveAdminAPI.saveCategory.bind(ReveAdminAPI) : null;
    const _origToggleCategoryStatus = ReveAdminAPI.toggleCategoryStatus ? ReveAdminAPI.toggleCategoryStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getCategories = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetCategories) return _origGetCategories(filters);
        const rows = await adminBackendFetch('/api/admin/categories');
        let list = (Array.isArray(rows) ? rows : []).map(c => ({
            id: c.id,
            slug: c.slug,
            name: c.name,
            defaultUnit: c.default_unit || 'Ly',
            displayOrder: Number(c.display_order || 0),
            isActive: c.is_active !== false,
            status: c.is_active === false ? 'INACTIVE' : 'ACTIVE'
        }));
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            list = list.filter(c => c.status === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(c => (c.name || '').toLowerCase().includes(q) || (c.slug || '').toLowerCase().includes(q));
        }
        return list;
    };

    ReveAdminAPI.saveCategory = async function (payload) {
        if (!isIntegratedMode() && _origSaveCategory) return _origSaveCategory(payload);
        if (payload && payload.id && !String(payload.id).startsWith('new')) {
            return adminBackendFetch('/api/admin/categories/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    defaultUnit: payload.defaultUnit,
                    displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : undefined,
                    isActive: payload.status ? payload.status === 'ACTIVE' : payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/categories', {
            method: 'POST',
            body: JSON.stringify({
                slug: payload.slug || String(payload.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                name: payload.name,
                defaultUnit: payload.defaultUnit || 'Ly',
                displayOrder: Number(payload.displayOrder || 0)
            })
        });
    };

    ReveAdminAPI.toggleCategoryStatus = async function (id, nextStatus) {
        if (!isIntegratedMode() && _origToggleCategoryStatus) return _origToggleCategoryStatus(id, nextStatus);
        return adminBackendFetch('/api/admin/categories/' + encodeURIComponent(id), {
            method: 'PUT',
            body: JSON.stringify({ isActive: nextStatus ? nextStatus === 'ACTIVE' : false })
        });
    };

    const _origGetCategoryById = ReveAdminAPI.getCategoryById ? ReveAdminAPI.getCategoryById.bind(ReveAdminAPI) : null;
    ReveAdminAPI.getCategoryById = async function (id) {
        if (!isIntegratedMode() && _origGetCategoryById) return _origGetCategoryById(id);
        const list = await ReveAdminAPI.getCategories({});
        return list.find(c => String(c.id) === String(id) || String(c.slug) === String(id)) || null;
    };

    const _origGetProducts = ReveAdminAPI.getProducts ? ReveAdminAPI.getProducts.bind(ReveAdminAPI) : null;
    const _origSaveProduct = ReveAdminAPI.saveProduct ? ReveAdminAPI.saveProduct.bind(ReveAdminAPI) : null;
    const _origToggleProductStatus = ReveAdminAPI.toggleProductStatus ? ReveAdminAPI.toggleProductStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getProducts = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetProducts) return _origGetProducts(filters);
        const pageData = await adminBackendFetch('/api/admin/products' + _qs({
            category: filters.category && filters.category !== 'all' ? filters.category : undefined,
            status: filters.status && filters.status !== 'all' ? filters.status : undefined,
            q: filters.search || filters.q,
            page: filters.page ? Math.max(0, Number(filters.page) - 1) : 0,
            size: filters.pageSize || filters.size || 100
        }));
        const items = Array.isArray(pageData?.items) ? pageData.items : (Array.isArray(pageData) ? pageData : []);
        return items.map(p => ({
            id: p.id,
            productCode: p.product_code,
            name: p.name,
            slug: p.slug,
            category: p.category_id,
            categoryId: p.category_id,
            categoryName: p.category_name || '',
            image: p.image || '/assets/Reve_logo.png',
            description: p.description || '',
            status: p.status || 'ACTIVE',
            skuCount: Number(p.sku_count || 0)
        }));
    };

    ReveAdminAPI.saveProduct = async function (payload) {
        if (!isIntegratedMode() && _origSaveProduct) return _origSaveProduct(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/products/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    description: payload.description,
                    status: payload.status
                })
            });
        }
        return adminBackendFetch('/api/admin/products', {
            method: 'POST',
            body: JSON.stringify({
                productCode: payload.productCode || ('PRD-' + Date.now()),
                name: payload.name,
                slug: payload.slug || (String(payload.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36)),
                categoryId: payload.categoryId || payload.category || 'ca-phe',
                baseUnit: payload.baseUnit || 'ly',
                image: payload.image || null,
                description: payload.description || ''
            })
        });
    };

    ReveAdminAPI.getProductById = async function (id) {
        if (!isIntegratedMode()) return null;
        const res = await ReveAdminAPI.getProducts({ page: 1, pageSize: 200 });
        const list = Array.isArray(res) ? res : (res?.data || []);
        return list.find(p => String(p.id) === String(id)) || null;
    };

    ReveAdminAPI.getProductSkus = async function (productId) {
        return adminBackendFetch('/api/admin/products/' + encodeURIComponent(productId) + '/skus');
    };

    ReveAdminAPI.createProductSku = async function (productId, payload) {
        return adminBackendFetch('/api/admin/products/' + encodeURIComponent(productId) + '/skus', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.updateProductSku = async function (skuId, payload) {
        return adminBackendFetch('/api/admin/skus/' + encodeURIComponent(skuId), {
            method: 'PUT',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.toggleProductStatus = async function (id, nextStatus) {
        if (!isIntegratedMode() && _origToggleProductStatus) return _origToggleProductStatus(id, nextStatus);
        return adminBackendFetch('/api/admin/products/' + encodeURIComponent(id), {
            method: 'PUT',
            body: JSON.stringify({ status: nextStatus || 'INACTIVE' })
        });
    };

    const _origGetToppings = ReveAdminAPI.getToppings ? ReveAdminAPI.getToppings.bind(ReveAdminAPI) : null;
    const _origSaveTopping = ReveAdminAPI.saveTopping ? ReveAdminAPI.saveTopping.bind(ReveAdminAPI) : null;
    const _origToggleToppingStatus = ReveAdminAPI.toggleToppingStatus ? ReveAdminAPI.toggleToppingStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getToppings = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetToppings) return _origGetToppings(filters);
        const rows = await adminBackendFetch('/api/admin/toppings');
        let list = (Array.isArray(rows) ? rows : []).map(t => ({
            id: t.id,
            name: t.name,
            image: t.image || '/assets/Reve_logo.png',
            isActive: t.is_active !== false,
            status: t.is_active === false ? 'INACTIVE' : 'ACTIVE'
        }));
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            list = list.filter(t => t.status === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(t => (t.name || '').toLowerCase().includes(q) || String(t.id).toLowerCase().includes(q));
        }
        return list;
    };

    ReveAdminAPI.saveTopping = async function (payload) {
        if (!isIntegratedMode() && _origSaveTopping) return _origSaveTopping(payload);
        if (payload && payload.isEdit && payload.id) {
            return adminBackendFetch('/api/admin/toppings/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    image: payload.image,
                    isActive: payload.status ? payload.status === 'ACTIVE' : payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/toppings', {
            method: 'POST',
            body: JSON.stringify({
                id: payload.id || ('TP-' + Date.now()),
                name: payload.name,
                image: payload.image || null
            })
        });
    };

    ReveAdminAPI.toggleToppingStatus = async function (id, nextStatus) {
        if (!isIntegratedMode() && _origToggleToppingStatus) return _origToggleToppingStatus(id, nextStatus);
        return adminBackendFetch('/api/admin/toppings/' + encodeURIComponent(id), {
            method: 'PUT',
            body: JSON.stringify({ isActive: nextStatus ? nextStatus === 'ACTIVE' : false })
        });
    };

    const _origGetCombos = ReveAdminAPI.getCombos ? ReveAdminAPI.getCombos.bind(ReveAdminAPI) : null;
    const _origSaveCombo = ReveAdminAPI.saveCombo ? ReveAdminAPI.saveCombo.bind(ReveAdminAPI) : null;
    const _origToggleComboStatus = ReveAdminAPI.toggleComboStatus ? ReveAdminAPI.toggleComboStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getCombos = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetCombos) return _origGetCombos(filters);
        const rows = await adminBackendFetch('/api/admin/combos');
        const all = (Array.isArray(rows) ? rows : []).map(c => ({
            id: c.id,
            code: c.code,
            nameVi: c.name_vi,
            nameEn: c.name_en || '',
            descVi: c.desc_vi || '',
            defaultComboPrice: Number(c.default_combo_price || 0),
            referenceRetailPrice: Number(c.reference_retail_price || 0),
            isActive: c.is_active !== false,
            isFeatured: Boolean(c.is_featured),
            status: c.is_active === false ? 'INACTIVE' : 'ACTIVE'
        }));
        let filtered = all;
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            filtered = filtered.filter(c => c.status === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            filtered = filtered.filter(c => (c.nameVi || '').toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const limit = Math.max(1, Number(filters.limit || 10));
        const start = (page - 1) * limit;
        return {
            combos: filtered.slice(start, start + limit),
            allFiltered: filtered,
            total: filtered.length,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
            stats: {
                totalCount: all.length,
                activeCount: all.filter(c => c.isActive).length,
                inactiveCount: all.filter(c => !c.isActive).length,
                featuredCount: all.filter(c => c.isFeatured).length
            }
        };
    };

    ReveAdminAPI.saveCombo = async function (payload) {
        if (!isIntegratedMode() && _origSaveCombo) return _origSaveCombo(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/combos/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    nameVi: payload.nameVi,
                    descVi: payload.descVi,
                    defaultComboPrice: payload.defaultComboPrice,
                    isActive: payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/combos', {
            method: 'POST',
            body: JSON.stringify({
                code: payload.code,
                nameVi: payload.nameVi,
                nameEn: payload.nameEn,
                descVi: payload.descVi,
                defaultComboPrice: payload.defaultComboPrice,
                referenceRetailPrice: payload.referenceRetailPrice,
                isFeatured: Boolean(payload.isFeatured)
            })
        });
    };

    ReveAdminAPI.toggleComboStatus = async function (id) {
        if (!isIntegratedMode() && _origToggleComboStatus) return _origToggleComboStatus(id);
        return adminBackendFetch('/api/admin/combos/' + encodeURIComponent(id) + '/status', { method: 'PATCH' });
    };

    // Pricebooks
    ReveAdminAPI.getPriceBooks = async function (filters = {}) {
        return adminBackendFetch('/api/admin/pricing/books' + _qs({
            market: filters.market && filters.market !== 'all' ? filters.market : undefined
        }));
    };

    const _origEnsurePricingLoaded = ReveAdminAPI.ensurePricingLoaded ? ReveAdminAPI.ensurePricingLoaded.bind(ReveAdminAPI) : null;
    const _origGetPricingItems = ReveAdminAPI.getPricingItems ? ReveAdminAPI.getPricingItems.bind(ReveAdminAPI) : null;
    const _origGetPricingComparison = ReveAdminAPI.getPricingComparison ? ReveAdminAPI.getPricingComparison.bind(ReveAdminAPI) : null;
    const _origGetPricingHistory = ReveAdminAPI.getPricingHistory ? ReveAdminAPI.getPricingHistory.bind(ReveAdminAPI) : null;
    const _origSavePriceAdjustment = ReveAdminAPI.savePriceAdjustment ? ReveAdminAPI.savePriceAdjustment.bind(ReveAdminAPI) : null;

    ReveAdminAPI.ensurePricingLoaded = async function () {
        if (!isIntegratedMode() && _origEnsurePricingLoaded) return _origEnsurePricingLoaded();
        const [itemsRes, books] = await Promise.all([
            ReveAdminAPI.getPricingItems({ page: 1, pageSize: 200 }),
            ReveAdminAPI.getPriceBooks({})
        ]);
        return {
            items: Array.isArray(itemsRes?.data) ? itemsRes.data : [],
            price_books: Array.isArray(books) ? books : []
        };
    };

    ReveAdminAPI.getPricingItems = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetPricingItems) return _origGetPricingItems(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || filters.size || 50));
        const pageData = await adminBackendFetch('/api/admin/pricing/items' + _qs({
            market: filters.market && filters.market !== 'ALL' && filters.market !== 'all' ? filters.market : undefined,
            branch: filters.branch && filters.branch !== 'ALL' && filters.branch !== 'all' ? filters.branch : undefined,
            priceBookId: filters.priceBookId,
            itemType: filters.itemType && filters.itemType !== 'ALL' ? filters.itemType : undefined,
            category: filters.category && filters.category !== 'ALL' && filters.category !== 'all' ? filters.category : undefined,
            q: filters.search || filters.q,
            page: page - 1,
            size: pageSize
        }));
        const raw = Array.isArray(pageData?.items) ? pageData.items : (Array.isArray(pageData) ? pageData : []);
        const total = Number(pageData?.total !== undefined ? pageData.total : raw.length);
        const data = raw.map(r => {
            const sell = Number(r.selling_price || 0);
            const mkt = String(r.market_code || '').toUpperCase();
            return {
                id: r.id,
                priceBookItemId: r.price_book_item_id || r.id,
                price_book_id: r.price_book_id,
                resolved_book: r.price_book_code || '',
                price_book_name: r.price_book_name || '',
                item_type: r.item_type || 'SKU',
                product_sku_id: r.product_sku_id,
                sku_code: r.sku_code || r.topping_id || String(r.combo_id || r.id),
                item_name: r.item_name || r.display_label || '',
                display_label: r.display_label || '',
                size: r.size_code || 'M',
                category: r.category_id || '',
                category_id: r.category_id || '',
                display_scope: r.branch_code || r.market_code || r.scope_type || 'GLOBAL_BASE',
                market_code: r.market_code || '',
                branch_code: r.branch_code || '',
                channel_code: r.channel_code || 'ALL',
                display_price: sell,
                selling_price: sell,
                hcm_pos: (!mkt || mkt === 'HCM') ? sell : 0,
                hcm_web: (!mkt || mkt === 'HCM') ? sell : 0,
                hn_pos: mkt === 'HN' ? sell : sell,
                hn_web: mkt === 'HN' ? sell : sell,
                dn_pos: mkt === 'DN' ? sell : sell,
                tax_rate: Number(r.default_tax_rate || 0.08),
                resolved_tax_rate: Number(r.default_tax_rate || 0.08),
                cogs: 0,
                display_cogs: 0,
                margin_pct: null,
                is_below_cost: false,
                missing_cogs: true,
                status: r.price_book_active === false ? 'INACTIVE' : 'ACTIVE'
            };
        });
        _integratedPricingItemsCache = data;
        return {
            data,
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
            kpis: {
                activeSkus: data.filter(m => m.display_price > 0).length,
                skuCount: data.filter(m => m.item_type === 'SKU').length,
                toppingCount: data.filter(m => m.item_type === 'TOPPING').length,
                comboCount: data.filter(m => m.item_type === 'COMBO').length,
                upcomingCount: 0,
                missingCount: data.filter(m => m.display_price <= 0).length,
                belowCostCount: 0,
                missingCogsCount: 0
            }
        };
    };

    ReveAdminAPI.getPricingComparison = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetPricingComparison) return _origGetPricingComparison(filters);
        const [books, itemsRes] = await Promise.all([
            ReveAdminAPI.getPriceBooks(filters),
            _integratedPricingItemsCache.length > 0
                ? Promise.resolve({ data: _integratedPricingItemsCache })
                : ReveAdminAPI.getPricingItems({ page: 1, pageSize: 200 })
        ]);
        let list = Array.isArray(itemsRes?.data) ? itemsRes.data.slice() : _integratedPricingItemsCache.slice();
        if (filters.category && filters.category !== 'ALL' && filters.category !== 'all') {
            list = list.filter(m => String(m.category_id || '') === String(filters.category));
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(m =>
                String(m.sku_code || '').toLowerCase().includes(q) ||
                String(m.item_name || '').toLowerCase().includes(q)
            );
        }
        const data = list.map(m => Object.assign({}, m, { diff: 0, diff_pct: 0 }));
        return { data, books: Array.isArray(books) ? books : [], items: data };
    };

    ReveAdminAPI.getPricingHistory = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetPricingHistory) return _origGetPricingHistory(filters);
        return { data: [], total: 0, page: 1, pageSize: 20 };
    };

    ReveAdminAPI.savePriceAdjustment = async function (payload) {
        if (!isIntegratedMode() && _origSavePriceAdjustment) return _origSavePriceAdjustment(payload);
        const sellingPrice = Number(payload.sellingPrice !== undefined ? payload.sellingPrice : payload.newPrice);
        let itemId = payload.priceBookItemId ? Number(payload.priceBookItemId) : null;
        let matched = null;
        if (!itemId && payload.skuCode) {
            matched = _integratedPricingItemsCache.find(x =>
                String(x.sku_code) === String(payload.skuCode) &&
                (!payload.market || payload.market === 'ALL' || !x.market_code || x.market_code === payload.market)
            ) || _integratedPricingItemsCache.find(x => String(x.sku_code) === String(payload.skuCode));
            if (matched) itemId = Number(matched.priceBookItemId);
        }
        const body = itemId
            ? { priceBookItemId: itemId, sellingPrice }
            : { priceBookId: Number(payload.priceBookId), productSkuId: Number(payload.productSkuId), sellingPrice };
        const res = await adminBackendFetch('/api/admin/pricing/adjust', {
            method: 'PUT',
            body: JSON.stringify(body)
        });
        return Object.assign({}, res, {
            scheduled: false,
            item: { item_name: matched?.item_name || payload.skuCode || ('#' + (res.priceBookItemId || '')) }
        });
    };

    // Customers & Loyalty (preserving server-side PII masking)
    const _origGetCustomers = ReveAdminAPI.getCustomers ? ReveAdminAPI.getCustomers.bind(ReveAdminAPI) : null;
    const _origToggleCustomerLock = ReveAdminAPI.toggleCustomerLock ? ReveAdminAPI.toggleCustomerLock.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getCustomers = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetCustomers) return _origGetCustomers(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || filters.size || 20));
        const pageData = await adminBackendFetch('/api/admin/customers' + _qs({
            q: filters.search || filters.q,
            status: filters.status && filters.status !== 'all' ? filters.status : undefined,
            marketCode: filters.marketCode && filters.marketCode !== 'all' ? filters.marketCode : undefined,
            page: page - 1,
            size: pageSize
        }));
        const items = Array.isArray(pageData?.items) ? pageData.items : (Array.isArray(pageData) ? pageData : []);
        const totalCount = Number(pageData?.total !== undefined ? pageData.total : items.length);
        const data = items.map(c => ({
            id: c.id,
            customerCode: c.customer_code,
            fullName: c.full_name,
            name: c.full_name,
            phone: c.phone || '',
            email: c.email || '',
            primaryMarketCode: c.primary_market_code || '',
            points: Number(c.current_points || 0),
            currentPoints: Number(c.current_points || 0),
            status: c.status || 'ACTIVE',
            createdAt: c.created_at
        }));
        return {
            data,
            totalCount,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(totalCount / pageSize))
        };
    };

    ReveAdminAPI.getCustomerById = async function (id) {
        return adminBackendFetch('/api/admin/customers/' + encodeURIComponent(id));
    };

    ReveAdminAPI.getCustomerPoints = async function (id, page = 0, size = 20) {
        return adminBackendFetch('/api/admin/customers/' + encodeURIComponent(id) + '/points' + _qs({ page, size }));
    };

    ReveAdminAPI.toggleCustomerLock = async function (id, reason = '') {
        if (!isIntegratedMode() && _origToggleCustomerLock) return _origToggleCustomerLock(id, reason);
        return adminBackendFetch('/api/admin/customers/' + encodeURIComponent(id) + '/lock', {
            method: 'PATCH',
            body: JSON.stringify({ reason: reason || '' })
        });
    };

    // Promotions, Vouchers, Flash Sales, Loyalty Gifts
    function normalizeVoucherDiscountType(raw) {
        const t = String(raw || 'FIXED').trim().toUpperCase();
        if (t === 'PERCENTAGE' || t === 'PERCENT') return 'PERCENT';
        if (t === 'FREESHIP' || t === 'SHIPPING') return 'FREESHIP';
        return 'FIXED';
    }

    const _origGetPromotions = ReveAdminAPI.getPromotions ? ReveAdminAPI.getPromotions.bind(ReveAdminAPI) : null;
    const _origSavePromotion = ReveAdminAPI.savePromotion ? ReveAdminAPI.savePromotion.bind(ReveAdminAPI) : null;
    const _origTogglePromotionStatus = ReveAdminAPI.togglePromotionStatus ? ReveAdminAPI.togglePromotionStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getVouchers = async function (filters = {}) {
        const rows = await adminBackendFetch('/api/admin/vouchers');
        let list = (Array.isArray(rows) ? rows : []).map(v => ({
            id: v.code,
            code: v.code,
            name: v.name,
            discountType: v.discount_type,
            discountValue: Number(v.discount_value || 0),
            minOrderValue: Number(v.min_order_value || 0),
            maxDiscount: v.max_discount != null ? Number(v.max_discount) : null,
            usageLimit: Number(v.usage_limit || 0),
            usedCount: Number(v.used_count || 0),
            scopeMode: v.scope_mode || 'ALL',
            isActive: v.is_active !== false,
            status: v.is_active === false ? 'INACTIVE' : 'ACTIVE',
            startDate: v.start_date,
            endDate: v.end_date
        }));
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            list = list.filter(v => v.status === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(v => (v.code || '').toLowerCase().includes(q) || (v.name || '').toLowerCase().includes(q));
        }
        return list;
    };

    ReveAdminAPI.getPromotions = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetPromotions) return _origGetPromotions(filters);
        const list = await ReveAdminAPI.getVouchers(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            totalCount: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize))
        };
    };

    ReveAdminAPI.savePromotion = async function (payload) {
        if (!isIntegratedMode() && _origSavePromotion) return _origSavePromotion(payload);
        if (payload && payload.isEdit && payload.code) {
            return adminBackendFetch('/api/admin/vouchers/' + encodeURIComponent(payload.code), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    usageLimit: payload.usageLimit !== undefined ? Number(payload.usageLimit) : undefined,
                    isActive: payload.status ? payload.status === 'ACTIVE' : payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/vouchers', {
            method: 'POST',
            body: JSON.stringify({
                code: payload.code,
                name: payload.name,
                discountType: normalizeVoucherDiscountType(payload.discountType),
                discountValue: Number(payload.discountValue || 0),
                minOrderValue: Number(payload.minOrderValue || 0),
                maxDiscount: payload.maxDiscount != null && payload.maxDiscount !== '' ? Number(payload.maxDiscount) : null,
                usageLimit: Number(payload.usageLimit || 100),
                isNewCustomerOnly: Boolean(payload.isNewCustomerOnly),
                startDate: payload.startDate || new Date().toISOString(),
                endDate: payload.endDate || new Date(Date.now() + 30 * 86400000).toISOString()
            })
        });
    };
    ReveAdminAPI.saveVoucher = ReveAdminAPI.savePromotion;

    ReveAdminAPI.togglePromotionStatus = async function (code) {
        if (!isIntegratedMode() && _origTogglePromotionStatus) return _origTogglePromotionStatus(code);
        return adminBackendFetch('/api/admin/vouchers/' + encodeURIComponent(code) + '/status', { method: 'PATCH' });
    };
    ReveAdminAPI.toggleVoucherStatus = ReveAdminAPI.togglePromotionStatus;

    const _origGetFlashSales = ReveAdminAPI.getFlashSales ? ReveAdminAPI.getFlashSales.bind(ReveAdminAPI) : null;
    const _origSaveFlashSale = ReveAdminAPI.saveFlashSale ? ReveAdminAPI.saveFlashSale.bind(ReveAdminAPI) : null;
    const _origToggleFlashSaleStatus = ReveAdminAPI.toggleFlashSaleStatus ? ReveAdminAPI.toggleFlashSaleStatus.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getFlashSales = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetFlashSales) return _origGetFlashSales(filters);
        const rows = await adminBackendFetch('/api/admin/flash-sales');
        return Array.isArray(rows) ? rows : [];
    };

    ReveAdminAPI.saveFlashSale = async function (payload) {
        if (!isIntegratedMode() && _origSaveFlashSale) return _origSaveFlashSale(payload);
        return adminBackendFetch('/api/admin/flash-sales', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.toggleFlashSaleStatus = async function (id) {
        if (!isIntegratedMode() && _origToggleFlashSaleStatus) return _origToggleFlashSaleStatus(id);
        return adminBackendFetch('/api/admin/flash-sales/' + encodeURIComponent(id) + '/status', { method: 'PATCH' });
    };

    const _origGetLoyaltyGifts = ReveAdminAPI.getLoyaltyGifts ? ReveAdminAPI.getLoyaltyGifts.bind(ReveAdminAPI) : null;
    const _origSaveLoyaltyGift = ReveAdminAPI.saveLoyaltyGift ? ReveAdminAPI.saveLoyaltyGift.bind(ReveAdminAPI) : null;

    ReveAdminAPI.getLoyaltyGifts = async function () {
        if (!isIntegratedMode() && _origGetLoyaltyGifts) return _origGetLoyaltyGifts();
        const rows = await adminBackendFetch('/api/admin/loyalty-gifts');
        return Array.isArray(rows) ? rows : [];
    };

    ReveAdminAPI.saveLoyaltyGift = async function (payload) {
        if (!isIntegratedMode() && _origSaveLoyaltyGift) return _origSaveLoyaltyGift(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/loyalty-gifts/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    pointsRequired: payload.pointsRequired !== undefined ? Number(payload.pointsRequired) : undefined,
                    isActive: payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/loyalty-gifts', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    // Inventory, Procurement, Transfers, Batches, Recipes & Suppliers (FE-INT-03A.2)
    let _integratedInvItemsCache = [];
    let _integratedInvStockCache = [];
    let _integratedInvBranchesCache = [];
    let _integratedSuppliersCache = [];

    const _origGetOfficialInventoryBranches = ReveAdminAPI.getOfficialInventoryBranches ? ReveAdminAPI.getOfficialInventoryBranches.bind(ReveAdminAPI) : null;
    ReveAdminAPI.getOfficialInventoryBranches = function (scope = {}) {
        if (!isIntegratedMode() && _origGetOfficialInventoryBranches) return _origGetOfficialInventoryBranches(scope);
        let list = _integratedInvBranchesCache.slice();
        if (scope && scope.marketCode && scope.marketCode !== 'all') {
            list = list.filter(b => b.market_code === scope.marketCode);
        }
        if (scope && scope.branchCode && scope.branchCode !== 'all') {
            list = list.filter(b => b.code === scope.branchCode || String(b.id) === String(scope.branchCode));
        }
        return list.map(b => ({
            id: b.id,
            code: b.code,
            name: b.name,
            marketCode: b.market_code,
            fullName: b.code + ' — ' + b.name
        }));
    };

    const _origEnsureInventoryLoaded = ReveAdminAPI.ensureInventoryLoaded ? ReveAdminAPI.ensureInventoryLoaded.bind(ReveAdminAPI) : null;
    const _origGetInventory = ReveAdminAPI.getInventory ? ReveAdminAPI.getInventory.bind(ReveAdminAPI) : null;
    const _origAdjustStock = ReveAdminAPI.adjustStock ? ReveAdminAPI.adjustStock.bind(ReveAdminAPI) : null;
    const _origGetPurchaseOrders = ReveAdminAPI.getPurchaseOrders ? ReveAdminAPI.getPurchaseOrders.bind(ReveAdminAPI) : null;
    const _origGetPurchaseOrderDetail = ReveAdminAPI.getPurchaseOrderDetail ? ReveAdminAPI.getPurchaseOrderDetail.bind(ReveAdminAPI) : null;
    const _origCreatePurchaseOrder = ReveAdminAPI.createPurchaseOrder ? ReveAdminAPI.createPurchaseOrder.bind(ReveAdminAPI) : null;
    const _origGetStockMovements = ReveAdminAPI.getStockMovements ? ReveAdminAPI.getStockMovements.bind(ReveAdminAPI) : null;
    const _origGetStockTransfers = ReveAdminAPI.getStockTransfers ? ReveAdminAPI.getStockTransfers.bind(ReveAdminAPI) : null;
    const _origCreateStockTransfer = ReveAdminAPI.createStockTransfer ? ReveAdminAPI.createStockTransfer.bind(ReveAdminAPI) : null;
    const _origConfirmTransferReceipt = ReveAdminAPI.confirmTransferReceipt ? ReveAdminAPI.confirmTransferReceipt.bind(ReveAdminAPI) : null;
    const _origGetStockAudits = ReveAdminAPI.getStockAudits ? ReveAdminAPI.getStockAudits.bind(ReveAdminAPI) : null;
    const _origGetInventoryBatches = ReveAdminAPI.getInventoryBatches ? ReveAdminAPI.getInventoryBatches.bind(ReveAdminAPI) : null;
    const _origDisposeExpiredBatch = ReveAdminAPI.disposeExpiredBatch ? ReveAdminAPI.disposeExpiredBatch.bind(ReveAdminAPI) : null;
    const _origGetRecipes = ReveAdminAPI.getRecipes ? ReveAdminAPI.getRecipes.bind(ReveAdminAPI) : null;
    const _origGetRecipeDetail = ReveAdminAPI.getRecipeDetail ? ReveAdminAPI.getRecipeDetail.bind(ReveAdminAPI) : null;
    const _origGetItemDetail = ReveAdminAPI.getItemDetail ? ReveAdminAPI.getItemDetail.bind(ReveAdminAPI) : null;

    function _invBranchParam(filters = {}) {
        const b = (filters.branchId && filters.branchId !== 'all' && filters.branchId !== 'ALL')
            ? filters.branchId
            : filters.branchCode;
        if (!b || b === 'all' || b === 'ALL') return undefined;
        if (/^\d+$/.test(String(b))) {
            const match = _integratedInvStockCache.find(x => String(x.branch_id) === String(b))
                || _integratedInvBranchesCache.find(x => String(x.id) === String(b));
            return match ? (match.branch_code || match.code) : undefined;
        }
        return String(b);
    }

    ReveAdminAPI.ensureInventoryLoaded = async function () {
        if (!isIntegratedMode() && _origEnsureInventoryLoaded) return _origEnsureInventoryLoaded();
        const [items, stockPage, branches] = await Promise.all([
            adminBackendFetch('/api/admin/inventory/items'),
            adminBackendFetch('/api/admin/inventory/stock?page=0&size=100'),
            adminBackendFetch('/api/admin/branches').catch(() => [])
        ]);
        _integratedInvItemsCache = Array.isArray(items) ? items : [];
        if (Array.isArray(branches) && branches.length > 0) {
            _integratedInvBranchesCache = branches;
        } else if (_integratedInvBranchesCache.length === 0 && Array.isArray(stockPage?.items)) {
            const seen = new Map();
            stockPage.items.forEach(r => {
                if (r.branch_id && !seen.has(r.branch_id)) {
                    seen.set(r.branch_id, { id: r.branch_id, code: r.branch_code, name: r.branch_name, market_code: r.market_code });
                }
            });
            _integratedInvBranchesCache = Array.from(seen.values());
        }
        const rawStock = Array.isArray(stockPage?.items) ? stockPage.items : [];
        const typeMap = new Map(_integratedInvItemsCache.map(i => [String(i.id), i.item_type]));
        _integratedInvStockCache = rawStock.map(r => Object.assign({}, r, {
            item_type: r.item_type || typeMap.get(String(r.inventory_item_id)) || 'RAW_MATERIAL',
            on_hand_qty: Number(r.physical_qty ?? r.on_hand_qty ?? 0),
            available_qty: Number(r.available_qty ?? 0),
            reserved_qty: Number(r.reserved_qty ?? 0),
            moving_avg_cost: Number(r.moving_avg_cost ?? 0),
            min_stock_threshold: Number(r.min_stock_threshold ?? 0)
        }));
        return { items: _integratedInvItemsCache, branchInventory: _integratedInvStockCache };
    };

    ReveAdminAPI.getInventoryItems = async function (filters = {}) {
        return adminBackendFetch('/api/admin/inventory/items' + _qs({
            q: filters.q || filters.search,
            itemType: filters.itemType && filters.itemType !== 'all' ? filters.itemType : undefined,
            activeOnly: filters.activeOnly
        }));
    };

    ReveAdminAPI.createInventoryItem = async function (payload) {
        return adminBackendFetch('/api/admin/inventory/items', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.updateInventoryItem = async function (id, payload) {
        return adminBackendFetch('/api/admin/inventory/items/' + encodeURIComponent(id), {
            method: 'PUT',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.getInventory = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetInventory) return _origGetInventory(filters);
        const loaded = await ReveAdminAPI.ensureInventoryLoaded();
        let list = (loaded.branchInventory || []).slice();
        const bCode = _invBranchParam(filters);
        if (bCode) list = list.filter(i => i.branch_code === bCode);
        if (filters.type && filters.type !== 'all') {
            list = list.filter(i => String(i.item_type || '').toUpperCase() === String(filters.type).toUpperCase());
        }
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            list = list.filter(i => {
                if (st === 'OUT') return i.available_qty <= 0;
                if (st === 'LOW') return i.available_qty > 0 && i.available_qty <= i.min_stock_threshold;
                if (st === 'SAFE') return i.available_qty > i.min_stock_threshold;
                return true;
            });
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(i =>
                String(i.item_code || '').toLowerCase().includes(q) ||
                String(i.item_name || '').toLowerCase().includes(q)
            );
        }
        const totalValue = list.reduce((s, i) => s + Math.round(i.on_hand_qty * i.moving_avg_cost), 0);
        const lowStockCount = list.filter(i => i.available_qty > 0 && i.available_qty <= i.min_stock_threshold).length;
        const safeCount = list.filter(i => i.available_qty > i.min_stock_threshold).length;
        const expiringCount = list.filter(i => Number(i.expired_qty || 0) > 0).length;
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalItems: new Set(list.map(i => i.inventory_item_id)).size,
            safeCount,
            totalValue,
            lowStockCount,
            expiringCount
        };
    };

    ReveAdminAPI.adjustStock = async function (payload) {
        if (!isIntegratedMode() && _origAdjustStock) return _origAdjustStock(payload);
        if (_integratedInvItemsCache.length === 0) await ReveAdminAPI.ensureInventoryLoaded();
        const item = _integratedInvItemsCache.find(i => String(i.item_code) === String(payload.sku) || String(i.id) === String(payload.inventoryItemId));
        if (!item) throw new Error('Không tìm thấy vật tư: ' + (payload.sku || payload.inventoryItemId));
        const branchId = Number(payload.branchId || 29);
        const qty = Math.abs(Number(payload.delta || payload.quantity || 0));
        const isOut = String(payload.type || '').toUpperCase().includes('OUT') || String(payload.type || '').toUpperCase().includes('WASTE') || Number(payload.delta) < 0;
        if (isOut) {
            const res = await adminBackendFetch('/api/admin/inventory/issue', {
                method: 'POST',
                body: JSON.stringify({
                    branchId,
                    inventoryItemId: item.id,
                    quantity: qty,
                    txnType: String(payload.type || '').toUpperCase().includes('WASTE') ? 'WASTE_SPOILAGE' : 'ADJUSTMENT_OUT',
                    note: payload.reason || 'Xuất kho'
                })
            });
            return { updatedItem: { name: item.name, stockQuantity: Number(res.afterOnHand ?? 0), unit: item.base_unit } };
        }
        const res = await adminBackendFetch('/api/admin/inventory/receive', {
            method: 'POST',
            body: JSON.stringify({
                branchId,
                inventoryItemId: item.id,
                quantity: qty,
                unitCost: Number(payload.unitCost || 0),
                expiredAt: payload.expiredAt || null,
                note: payload.reason || 'Nhập kho'
            })
        });
        return { updatedItem: { name: item.name, stockQuantity: Number(res.afterOnHand ?? 0), unit: item.base_unit } };
    };

    ReveAdminAPI.getPurchaseOrders = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetPurchaseOrders) return _origGetPurchaseOrders(filters);
        const rows = await adminBackendFetch('/api/admin/purchase-orders' + _qs({ branchCode: _invBranchParam(filters) }));
        let list = Array.isArray(rows) ? rows : [];
        if (filters.supplierId && filters.supplierId !== 'all') {
            list = list.filter(p => String(p.supplier_id) === String(filters.supplierId));
        }
        if (filters.status && filters.status !== 'all') {
            list = list.filter(p => String(p.status).toUpperCase() === String(filters.status).toUpperCase());
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(p => String(p.po_code || '').toLowerCase().includes(q) || String(p.supplier_name || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalOrders: list.length,
            completedOrders: list.filter(p => p.status === 'RECEIVED').length,
            totalAmount: list.reduce((s, p) => s + Number(p.total_amount || 0), 0),
            totalSuppliers: new Set(list.map(p => p.supplier_id)).size
        };
    };

    ReveAdminAPI.getPurchaseOrderDetail = async function (poId) {
        if (!isIntegratedMode() && _origGetPurchaseOrderDetail) return _origGetPurchaseOrderDetail(poId);
        return adminBackendFetch('/api/admin/purchase-orders/' + encodeURIComponent(poId));
    };

    ReveAdminAPI.createPurchaseOrder = async function (payload) {
        if (!isIntegratedMode() && _origCreatePurchaseOrder) return _origCreatePurchaseOrder(payload);
        if (_integratedInvItemsCache.length === 0) await ReveAdminAPI.ensureInventoryLoaded();
        const rawItems = Array.isArray(payload.items) ? payload.items : [];
        const items = rawItems.map(it => {
            const found = _integratedInvItemsCache.find(x => String(x.id) === String(it.inventoryItemId) || String(x.item_code) === String(it.sku || it.item_code));
            return {
                inventoryItemId: found ? found.id : Number(it.inventoryItemId),
                qtyOrdered: Number(it.qtyOrdered || it.quantity || it.qty || 1),
                unitPricePurchase: Number(it.unitPricePurchase || it.unitPrice || it.unitCost || 0),
                conversionFactor: Number(it.conversionFactor || 1),
                batchCode: it.batchCode || null,
                expiredAt: it.expiredAt || null
            };
        });
        return adminBackendFetch('/api/admin/purchase-orders', {
            method: 'POST',
            body: JSON.stringify({
                branchId: Number(payload.branchId),
                supplierId: Number(payload.supplierId),
                note: payload.note || '',
                items
            })
        });
    };

    ReveAdminAPI.receivePurchaseOrder = async function (poId, payload = {}) {
        return adminBackendFetch('/api/admin/purchase-orders/' + encodeURIComponent(poId) + '/receive', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.getStockMovements = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetStockMovements) return _origGetStockMovements(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const pageData = await adminBackendFetch('/api/admin/inventory/receipts' + _qs({
            branchCode: _invBranchParam(filters),
            txnType: filters.reason && filters.reason !== 'all' ? filters.reason : undefined,
            page: page - 1,
            size: pageSize
        }));
        const raw = Array.isArray(pageData?.items) ? pageData.items : [];
        const data = raw.map(r => ({
            id: r.id,
            type: r.txn_type,
            delta: Number(r.qty_change || 0),
            unitCost: Number(r.unit_cost || 0),
            totalCost: Number(r.total_cost || 0),
            createdAt: r.created_at,
            reason: r.note || r.txn_type,
            sku: r.item_code,
            itemName: r.item_name,
            branchName: r.branch_code
        }));
        const total = Number(pageData?.total !== undefined ? pageData.total : data.length);
        return {
            data,
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
            totalCount: total,
            barCount: data.filter(m => m.type === 'SALE_EXPORT').length,
            wasteCount: data.filter(m => String(m.type || '').startsWith('WASTE_')).length,
            totalCost: data.reduce((s, m) => s + Number(m.totalCost || 0), 0)
        };
    };

    ReveAdminAPI.getStockTransfers = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetStockTransfers) return _origGetStockTransfers(filters);
        const rows = await adminBackendFetch('/api/admin/inventory/transfers' + _qs({ branchCode: _invBranchParam(filters) }));
        let list = Array.isArray(rows) ? rows : [];
        if (filters.status && filters.status !== 'all') {
            list = list.filter(t => String(t.status).toUpperCase() === String(filters.status).toUpperCase());
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalTransfers: list.length,
            inTransitCount: list.filter(t => t.status === 'IN_TRANSIT').length,
            completedCount: list.filter(t => t.status === 'COMPLETED').length,
            pendingCount: list.filter(t => t.status === 'DRAFT').length
        };
    };

    ReveAdminAPI.createStockTransfer = async function (payload) {
        if (!isIntegratedMode() && _origCreateStockTransfer) return _origCreateStockTransfer(payload);
        if (_integratedInvItemsCache.length === 0) await ReveAdminAPI.ensureInventoryLoaded();
        const codeKey = payload.itemCode || payload.sku;
        const found = _integratedInvItemsCache.find(x => String(x.id) === String(payload.inventoryItemId) || (codeKey && String(x.item_code) === String(codeKey)));
        const items = Array.isArray(payload.items) && payload.items.length > 0
            ? payload.items.map(it => {
                const itCode = it.itemCode || it.sku;
                const f = _integratedInvItemsCache.find(x => String(x.id) === String(it.inventoryItemId) || (itCode && String(x.item_code) === String(itCode)));
                return { inventoryItemId: f ? f.id : Number(it.inventoryItemId), quantity: Number(it.quantity || it.qty || 1) };
            })
            : [{ inventoryItemId: found ? found.id : Number(payload.inventoryItemId), quantity: Number(payload.qty || payload.quantity || 1) }];
        return adminBackendFetch('/api/admin/inventory/transfers', {
            method: 'POST',
            body: JSON.stringify({
                fromBranchId: Number(payload.fromBranchId),
                toBranchId: Number(payload.toBranchId),
                note: payload.note || '',
                items
            })
        });
    };

    ReveAdminAPI.confirmTransferReceipt = async function (transferId) {
        if (!isIntegratedMode() && _origConfirmTransferReceipt) return _origConfirmTransferReceipt(transferId);
        return adminBackendFetch('/api/admin/inventory/transfers/' + encodeURIComponent(transferId) + '/complete', { method: 'PATCH' });
    };

    ReveAdminAPI.getStockAudits = async function (scope = {}) {
        if (!isIntegratedMode() && _origGetStockAudits) return _origGetStockAudits(scope);
        const pageData = await adminBackendFetch('/api/admin/inventory/receipts' + _qs({
            branchCode: _invBranchParam(scope),
            page: 0,
            size: 50
        }));
        const rows = (Array.isArray(pageData?.items) ? pageData.items : [])
            .filter(r => r.ref_type === 'STOCK_AUDIT' || String(r.txn_type || '').startsWith('ADJUSTMENT_'));
        return { data: rows, total: rows.length };
    };

    ReveAdminAPI.auditStock = async function (payload) {
        return adminBackendFetch('/api/admin/inventory/audit', {
            method: 'POST',
            body: JSON.stringify({
                branchId: Number(payload.branchId),
                inventoryItemId: Number(payload.inventoryItemId),
                actualQty: Number(payload.actualQty),
                note: payload.note || ''
            })
        });
    };

    ReveAdminAPI.getInventoryBatches = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetInventoryBatches) return _origGetInventoryBatches(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const pageData = await adminBackendFetch('/api/admin/inventory/batches' + _qs({
            branchCode: _invBranchParam(filters),
            expiredOnly: filters.expiryStatus === 'EXPIRED' ? true : undefined,
            page: 0,
            size: 100
        }));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        let list = (Array.isArray(pageData?.items) ? pageData.items : []).map(b => {
            let daysLeft = null;
            if (b.expired_at) {
                const exp = new Date(b.expired_at);
                exp.setHours(0, 0, 0, 0);
                daysLeft = Math.round((exp - today) / 86400000);
            }
            let expiryStatus = 'GOOD';
            if (b.is_expired || (daysLeft !== null && daysLeft <= 0)) expiryStatus = 'EXPIRED';
            else if (daysLeft !== null && daysLeft <= 7) expiryStatus = 'NEAR_EXPIRY';
            return Object.assign({}, b, { days_to_expiry: daysLeft, expiry_status: expiryStatus });
        });
        if (filters.expiryStatus && filters.expiryStatus !== 'all') {
            if (filters.expiryStatus === 'EXPIRED') list = list.filter(b => b.is_expired || (b.days_to_expiry !== null && b.days_to_expiry <= 0));
            else if (filters.expiryStatus === 'NEAR_EXPIRY') list = list.filter(b => b.days_to_expiry !== null && b.days_to_expiry > 0 && b.days_to_expiry <= 7);
            else if (filters.expiryStatus === 'GOOD') list = list.filter(b => b.days_to_expiry === null || b.days_to_expiry > 7);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(b => String(b.batch_code || '').toLowerCase().includes(q) || String(b.item_code || '').toLowerCase().includes(q) || String(b.item_name || '').toLowerCase().includes(q));
        }
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalBatches: list.length,
            goodCount: list.filter(b => b.days_to_expiry === null || b.days_to_expiry > 7).length,
            nearExpiryCount: list.filter(b => b.days_to_expiry !== null && b.days_to_expiry > 0 && b.days_to_expiry <= 7).length,
            expiredCount: list.filter(b => b.is_expired || (b.days_to_expiry !== null && b.days_to_expiry <= 0)).length
        };
    };

    ReveAdminAPI.disposeExpiredBatch = async function (payload) {
        if (!isIntegratedMode() && _origDisposeExpiredBatch) return _origDisposeExpiredBatch(payload);
        return adminBackendFetch('/api/admin/inventory/batches/' + encodeURIComponent(payload.batchId) + '/dispose', {
            method: 'POST',
            body: JSON.stringify({ qty: payload.qty, reason: payload.reason || 'Xuất hủy lô hết hạn' })
        });
    };

    ReveAdminAPI.getRecipes = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetRecipes) return _origGetRecipes(filters);
        const rows = await adminBackendFetch('/api/admin/inventory/recipes');
        const byId = new Map();
        (Array.isArray(rows) ? rows : []).forEach(r => {
            if (!byId.has(r.recipe_id)) {
                byId.set(r.recipe_id, {
                    id: r.recipe_id,
                    recipe_id: r.recipe_id,
                    target_type: r.target_type,
                    product_sku_id: r.product_sku_id,
                    sku_code: r.sku_code,
                    target_name: r.product_name || r.topping_id || r.sku_code,
                    size_label: r.size_label,
                    portion_note: r.portion_note,
                    ingredients: []
                });
            }
            byId.get(r.recipe_id).ingredients.push({
                inventory_item_id: r.inventory_item_id,
                item_code: r.item_code,
                item_name: r.ingredient_name,
                base_unit: r.base_unit,
                qty_per_portion: Number(r.qty_per_portion || 0),
                waste_factor: Number(r.waste_factor || 1)
            });
        });
        let list = Array.from(byId.values());
        if (filters.targetType && filters.targetType !== 'all') {
            list = list.filter(r => r.target_type === filters.targetType);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(r => String(r.target_name || '').toLowerCase().includes(q) || String(r.sku_code || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        const totalIng = list.reduce((s, r) => s + r.ingredients.length, 0);
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalBom: list.length,
            drinkCount: list.filter(r => r.target_type === 'SKU').length,
            toppingCount: list.filter(r => r.target_type === 'TOPPING').length,
            avgIngredients: list.length > 0 ? Number((totalIng / list.length).toFixed(1)) : 0
        };
    };

    ReveAdminAPI.getRecipeDetail = async function (recipeId) {
        if (!isIntegratedMode() && _origGetRecipeDetail) return _origGetRecipeDetail(recipeId);
        const res = await ReveAdminAPI.getRecipes({ page: 1, pageSize: 200 });
        return (res.data || []).find(r => String(r.recipe_id) === String(recipeId)) || null;
    };

    ReveAdminAPI.createRecipe = async function (payload) {
        return adminBackendFetch('/api/admin/inventory/recipes', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    };

    ReveAdminAPI.getItemDetail = async function (sku, scope = {}) {
        if (!isIntegratedMode() && _origGetItemDetail) return _origGetItemDetail(sku, scope);
        const [inv, batches, movements] = await Promise.all([
            ReveAdminAPI.getInventory({ ...scope, search: sku, page: 1, pageSize: 50 }),
            ReveAdminAPI.getInventoryBatches({ ...scope, search: sku, page: 1, pageSize: 50 }),
            ReveAdminAPI.getStockMovements({ ...scope, page: 1, pageSize: 20 })
        ]);
        const item = (inv.data || []).find(i => i.item_code === sku) || (inv.data || [])[0] || null;
        return {
            item,
            batches: batches.data || [],
            movements: (movements.data || []).filter(m => !sku || m.sku === sku)
        };
    };

    // Suppliers (no suppliers_master.json or localStorage fallback in INTEGRATED mode)
    const _origEnsureSuppliersLoaded = ReveAdminAPI.ensureSuppliersLoaded ? ReveAdminAPI.ensureSuppliersLoaded.bind(ReveAdminAPI) : null;
    const _origGetSuppliers = ReveAdminAPI.getSuppliers.bind(ReveAdminAPI);
    const _origGetSupplierDetail = ReveAdminAPI.getSupplierDetail ? ReveAdminAPI.getSupplierDetail.bind(ReveAdminAPI) : null;
    const _origSaveSupplier = ReveAdminAPI.saveSupplier ? ReveAdminAPI.saveSupplier.bind(ReveAdminAPI) : null;
    const _origToggleSupplierStatus = ReveAdminAPI.toggleSupplierStatus ? ReveAdminAPI.toggleSupplierStatus.bind(ReveAdminAPI) : null;
    const _origDeleteSupplier = ReveAdminAPI.deleteSupplier ? ReveAdminAPI.deleteSupplier.bind(ReveAdminAPI) : null;

    ReveAdminAPI.ensureSuppliersLoaded = async function () {
        if (!isIntegratedMode() && _origEnsureSuppliersLoaded) return _origEnsureSuppliersLoaded();
        const rows = await adminBackendFetch('/api/admin/suppliers');
        _integratedSuppliersCache = Array.isArray(rows) ? rows : [];
        return _integratedSuppliersCache;
    };

    ReveAdminAPI.getSuppliers = async function (filters = {}) {
        if (!isIntegratedMode()) return _origGetSuppliers(filters);
        const [rows, pos] = await Promise.all([
            adminBackendFetch('/api/admin/suppliers'),
            adminBackendFetch('/api/admin/purchase-orders').catch(() => [])
        ]);
        _integratedSuppliersCache = Array.isArray(rows) ? rows : [];
        const poList = Array.isArray(pos) ? pos : [];
        let list = _integratedSuppliersCache.map(s => {
            const supPos = poList.filter(p => String(p.supplier_id) === String(s.id));
            return {
                id: s.id,
                code: s.code,
                name: s.name,
                contactName: s.contact_name || '',
                phone: s.phone || '',
                email: s.email || '',
                address: s.address || '',
                isActive: s.is_active !== false,
                status: s.is_active === false ? 'INACTIVE' : 'ACTIVE',
                poCount: supPos.length,
                totalSpend: supPos.filter(p => p.status === 'RECEIVED').reduce((acc, p) => acc + Number(p.total_amount || 0), 0)
            };
        });
        if (filters.status && filters.status !== 'all') {
            const st = String(filters.status).toUpperCase();
            list = list.filter(s => s.status === st);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(s => String(s.code || '').toLowerCase().includes(q) || String(s.name || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalSuppliers: _integratedSuppliersCache.length,
            activeSuppliers: _integratedSuppliersCache.filter(s => s.is_active !== false).length,
            activePeriodSuppliers: list.filter(s => s.poCount > 0).length,
            totalSpend: list.reduce((acc, s) => acc + s.totalSpend, 0),
            receivedPoCount: poList.filter(p => p.status === 'RECEIVED').length,
            canReadFinance: true,
            dataCutoffDate: new Date().toISOString().slice(0, 10)
        };
    };

    ReveAdminAPI.getSupplierDetail = async function (supplierId) {
        if (!isIntegratedMode() && _origGetSupplierDetail) return _origGetSupplierDetail(supplierId);
        return adminBackendFetch('/api/admin/suppliers/' + encodeURIComponent(supplierId));
    };

    ReveAdminAPI.saveSupplier = async function (payload) {
        if (!isIntegratedMode() && _origSaveSupplier) return _origSaveSupplier(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/suppliers/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    name: payload.name,
                    contactName: payload.contactName,
                    phone: payload.phone,
                    email: payload.email,
                    address: payload.address,
                    isActive: payload.status ? payload.status === 'ACTIVE' : payload.isActive
                })
            });
        }
        return adminBackendFetch('/api/admin/suppliers', {
            method: 'POST',
            body: JSON.stringify({
                code: payload.code,
                name: payload.name,
                contactName: payload.contactName,
                phone: payload.phone,
                email: payload.email,
                address: payload.address
            })
        });
    };

    ReveAdminAPI.toggleSupplierStatus = async function (supplierId) {
        if (!isIntegratedMode() && _origToggleSupplierStatus) return _origToggleSupplierStatus(supplierId);
        return adminBackendFetch('/api/admin/suppliers/' + encodeURIComponent(supplierId) + '/status', { method: 'PATCH' });
    };

    ReveAdminAPI.deleteSupplier = async function (supplierId) {
        if (!isIntegratedMode() && _origDeleteSupplier) return _origDeleteSupplier(supplierId);
        return adminBackendFetch('/api/admin/suppliers/' + encodeURIComponent(supplierId), { method: 'DELETE' });
    };

    // Workforce, Staff Accounts, RBAC, Audit Logs & System Settings (FE-INT-03A.3)
    const _origEnsureEmployeesLoaded = ReveAdminAPI.ensureEmployeesLoaded ? ReveAdminAPI.ensureEmployeesLoaded.bind(ReveAdminAPI) : null;
    const _origGetEmployees = ReveAdminAPI.getEmployees ? ReveAdminAPI.getEmployees.bind(ReveAdminAPI) : null;
    const _origGetEmployeeDetail = ReveAdminAPI.getEmployeeDetail ? ReveAdminAPI.getEmployeeDetail.bind(ReveAdminAPI) : null;
    const _origSaveEmployee = ReveAdminAPI.saveEmployee ? ReveAdminAPI.saveEmployee.bind(ReveAdminAPI) : null;
    const _origTerminateEmployee = ReveAdminAPI.terminateEmployee ? ReveAdminAPI.terminateEmployee.bind(ReveAdminAPI) : null;
    const _origGetWorkShifts = ReveAdminAPI.getWorkShifts ? ReveAdminAPI.getWorkShifts.bind(ReveAdminAPI) : null;
    const _origGetAttendanceLogs = ReveAdminAPI.getAttendanceLogs ? ReveAdminAPI.getAttendanceLogs.bind(ReveAdminAPI) : null;
    const _origGetAdminRolesAndMatrix = ReveAdminAPI.getAdminRolesAndMatrix ? ReveAdminAPI.getAdminRolesAndMatrix.bind(ReveAdminAPI) : null;
    const _origUpdateRolePermissionsBatch = ReveAdminAPI.updateRolePermissionsBatch ? ReveAdminAPI.updateRolePermissionsBatch.bind(ReveAdminAPI) : null;
    const _origSaveAdminUser = ReveAdminAPI.saveAdminUser ? ReveAdminAPI.saveAdminUser.bind(ReveAdminAPI) : null;
    const _origGetAuditLogsFiltered = ReveAdminAPI.getAuditLogsFiltered ? ReveAdminAPI.getAuditLogsFiltered.bind(ReveAdminAPI) : null;
    const _origSaveSettings = ReveAdminAPI.saveSettings ? ReveAdminAPI.saveSettings.bind(ReveAdminAPI) : null;

    let _integratedEmployeesCache = [];
    let _integratedRolePermsCache = {};

    function _mapEmpRow(e) {
        const stRaw = String(e.status || 'ACTIVE').toUpperCase();
        const statusVi = stRaw === 'ON_LEAVE' ? 'Nghỉ phép' : (stRaw === 'TERMINATED' ? 'Ngừng làm việc' : 'Đang làm việc');
        return {
            id: e.id,
            code: e.employee_code,
            employeeCode: e.employee_code,
            name: e.full_name,
            fullName: e.full_name,
            phone: e.phone || '',
            email: e.email || '',
            job_title: e.job_title || 'BARISTA',
            position: e.job_title || 'BARISTA',
            employment_type: e.employment_type || 'FULL_TIME',
            hire_date: e.hire_date,
            status: statusVi,
            rawStatus: stRaw,
            is_active: stRaw !== 'TERMINATED',
            branch_id: e.branch_id || null,
            branch_code: e.branch_code || 'HQ',
            branch_name: e.branch_name || e.branch_code || 'Hội sở',
            department: e.branch_code ? 'Vận Hành Cửa Hàng' : 'Hội Sở',
            user_account_id: e.user_account_id || null,
            username: e.username || null
        };
    }

    ReveAdminAPI.ensureEmployeesLoaded = async function () {
        if (!isIntegratedMode() && _origEnsureEmployeesLoaded) return _origEnsureEmployeesLoaded();
        const pageData = await adminBackendFetch('/api/admin/employees?page=0&size=100');
        const items = Array.isArray(pageData?.items) ? pageData.items : [];
        _integratedEmployeesCache = items.map(_mapEmpRow);
        return _integratedEmployeesCache;
    };

    ReveAdminAPI.getEmployees = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetEmployees) return _origGetEmployees(filters);
        const branchParam = (filters.branchId && filters.branchId !== 'all' && filters.branchId !== 'hq') ? filters.branchId : undefined;
        const pageData = await adminBackendFetch('/api/admin/employees' + _qs({
            branchCode: branchParam && !/^\d+$/.test(String(branchParam)) ? branchParam : undefined,
            page: 0,
            size: 100
        }));
        const raw = Array.isArray(pageData?.items) ? pageData.items : [];
        let list = raw.map(_mapEmpRow);
        _integratedEmployeesCache = list.slice();

        if (filters.branchId && filters.branchId !== 'all') {
            if (filters.branchId === 'hq') list = list.filter(e => !e.branch_code || e.branch_code === 'HQ');
            else list = list.filter(e => String(e.branch_code) === String(filters.branchId) || String(e.branch_id) === String(filters.branchId));
        }
        if (filters.empType && filters.empType !== 'all') {
            list = list.filter(e => e.employment_type === filters.empType);
        }
        if (filters.status && filters.status !== 'all') {
            list = list.filter(e => e.rawStatus === String(filters.status).toUpperCase() || e.status === filters.status);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(e =>
                String(e.code || '').toLowerCase().includes(q) ||
                String(e.name || '').toLowerCase().includes(q) ||
                String(e.email || '').toLowerCase().includes(q)
            );
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 10));
        const start = (page - 1) * pageSize;
        return {
            data: list.slice(start, start + pageSize),
            total: list.length,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
            totalEmployees: list.length,
            activeEmployees: list.filter(e => e.is_active).length,
            fullTimeCount: list.filter(e => e.employment_type === 'FULL_TIME').length,
            partTimeCount: list.filter(e => e.employment_type === 'PART_TIME').length,
            chainTotal: _integratedEmployeesCache.length
        };
    };

    ReveAdminAPI.getEmployeeDetail = async function (empId) {
        if (!isIntegratedMode() && _origGetEmployeeDetail) return _origGetEmployeeDetail(empId);
        const res = await adminBackendFetch('/api/admin/employees/' + encodeURIComponent(empId));
        const logs = Array.isArray(res?.attendanceLogs) ? res.attendanceLogs : [];
        return {
            employee: _mapEmpRow(res),
            attendanceLogs: logs,
            shiftStats: { totalShifts: logs.length }
        };
    };

    ReveAdminAPI.saveEmployee = async function (payload) {
        if (!isIntegratedMode() && _origSaveEmployee) return _origSaveEmployee(payload);
        const rawBranch = payload.branchId != null ? String(payload.branchId).trim() : '';
        const body = {
            employeeCode: payload.code || payload.employeeCode,
            fullName: payload.name || payload.fullName,
            phone: payload.phone || null,
            email: payload.email || null,
            jobTitle: payload.job_title || payload.jobTitle || payload.position || 'BARISTA',
            employmentType: payload.employment_type || payload.employmentType || 'FULL_TIME',
            branchId: /^\d+$/.test(rawBranch) ? Number(rawBranch) : undefined,
            branchCode: (rawBranch && !/^\d+$/.test(rawBranch) && rawBranch.toLowerCase() !== 'hq') ? rawBranch.toUpperCase() : undefined,
            hireDate: payload.hire_date || payload.hireDate
        };
        const saved = (payload && payload.id)
            ? await adminBackendFetch('/api/admin/employees/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify(body)
            })
            : await adminBackendFetch('/api/admin/employees', {
                method: 'POST',
                body: JSON.stringify(body)
            });
        return saved ? _mapEmpRow(saved) : saved;
    };

    ReveAdminAPI.terminateEmployee = async function (empId, reason = '') {
        if (!isIntegratedMode() && _origTerminateEmployee) return _origTerminateEmployee(empId, reason);
        return adminBackendFetch('/api/admin/employees/' + encodeURIComponent(empId) + '/status', {
            method: 'PATCH',
            body: JSON.stringify({ status: 'TERMINATED', reason })
        });
    };

    ReveAdminAPI.getWorkShifts = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetWorkShifts) return _origGetWorkShifts(filters);
        const rows = await adminBackendFetch('/api/admin/shifts' + _qs({
            branchCode: filters.branchId && filters.branchId !== 'all' ? filters.branchId : undefined
        }));
        const shifts = Array.isArray(rows) ? rows : [];
        return { data: shifts, shifts, total: shifts.length };
    };

    ReveAdminAPI.getAttendanceLogs = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetAttendanceLogs) return _origGetAttendanceLogs(filters);
        const rows = await adminBackendFetch('/api/admin/attendance' + _qs({
            branchCode: filters.branchId && filters.branchId !== 'all' ? filters.branchId : undefined
        }));
        const records = Array.isArray(rows) ? rows : [];
        return { data: records, records, total: records.length };
    };

    ReveAdminAPI.getAdminUsers = async function (filters = {}) {
        const rows = await adminBackendFetch('/api/admin/users');
        let list = (Array.isArray(rows) ? rows : []).map(u => {
            const roleScopes = Array.isArray(u.roleScopes) ? u.roleScopes.map(rs => ({
                id: rs.id,
                roleCode: rs.role_code,
                roleName: rs.role_name,
                scopeType: rs.scope_type,
                marketId: rs.market_code || '',
                branchId: rs.branch_code || '',
                isActive: rs.is_active !== false
            })) : [];
            const scopeBranch = u.branch_code || (u.market_code ? 'MARKET:' + u.market_code : 'ALL');
            return {
                id: u.id,
                username: u.username,
                fullName: u.full_name || u.username,
                employeeCode: u.employee_code || '',
                employeeId: u.employee_id || null,
                email: u.email,
                role: u.role_code || 'BARISTA',
                roleName: u.role_name || '',
                scopeType: u.scope_type || 'GLOBAL',
                marketCode: u.market_code || '',
                branchCode: u.branch_code || '',
                scopeBranch,
                roleScopes,
                status: u.status || 'ACTIVE',
                lastLoginAt: u.last_login_at
            };
        });
        if (filters.role && filters.role !== 'ALL' && filters.role !== 'all') {
            list = list.filter(u => u.role === filters.role);
        }
        if (filters.status && filters.status !== 'ALL' && filters.status !== 'all') {
            list = list.filter(u => u.status === filters.status);
        }
        if (filters.scopeBranch && filters.scopeBranch !== 'ALL' && filters.scopeBranch !== 'all') {
            list = list.filter(u => u.scopeBranch === filters.scopeBranch || u.branchCode === filters.scopeBranch || u.marketCode === filters.scopeBranch);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(u =>
                String(u.username || '').toLowerCase().includes(q) ||
                String(u.fullName || '').toLowerCase().includes(q) ||
                String(u.employeeCode || '').toLowerCase().includes(q) ||
                String(u.email || '').toLowerCase().includes(q)
            );
        }
        return list;
    };

    ReveAdminAPI.saveAdminUser = async function (payload) {
        if (!isIntegratedMode() && _origSaveAdminUser) return _origSaveAdminUser(payload);
        if (payload && payload.id) {
            return adminBackendFetch('/api/admin/users/' + encodeURIComponent(payload.id), {
                method: 'PUT',
                body: JSON.stringify({
                    email: payload.email,
                    password: payload.password || undefined,
                    role: payload.role,
                    scopeBranch: payload.scopeBranch,
                    roleScopes: payload.roleScopes,
                    status: payload.status
                })
            });
        }
        return adminBackendFetch('/api/admin/users', {
            method: 'POST',
            body: JSON.stringify({
                username: payload.username,
                email: payload.email,
                password: payload.password,
                employeeCode: payload.employeeCode,
                employeeId: payload.employeeId,
                role: payload.role,
                scopeBranch: payload.scopeBranch,
                roleScopes: payload.roleScopes
            })
        });
    };

    ReveAdminAPI.toggleAdminUserStatus = async function (userId) {
        const users = await ReveAdminAPI.getAdminUsers();
        const u = users.find(x => String(x.id) === String(userId));
        const nextStatus = u && u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
        return adminBackendFetch('/api/admin/users/' + encodeURIComponent(userId), {
            method: 'PATCH',
            body: JSON.stringify({ status: nextStatus })
        });
    };

    ReveAdminAPI.getAdminRolesAndMatrix = async function () {
        if (!isIntegratedMode() && _origGetAdminRolesAndMatrix) return _origGetAdminRolesAndMatrix();
        const data = await adminBackendFetch('/api/admin/roles');
        const roles = (Array.isArray(data?.roles) ? data.roles : []).map(r => ({
            id: r.id,
            code: r.code,
            name: r.name,
            description: r.description || r.name,
            isSystem: r.is_system !== false,
            scope: r.code === 'SUPER_ADMIN' || r.code === 'OPS_MANAGER' || r.code === 'ACCOUNTANT' ? 'ALL' : 'BRANCH'
        }));
        const perms = Array.isArray(data?.permissions) ? data.permissions : [];
        const rolePerms = Array.isArray(data?.rolePermissions) ? data.rolePermissions : [];
        const matrix = {};
        _integratedRolePermsCache = {};
        roles.forEach(r => {
            matrix[r.code] = {};
            _integratedRolePermsCache[r.code] = new Set();
        });
        rolePerms.forEach(rp => {
            const rc = rp.role_code;
            const pc = String(rp.permission_code || '');
            if (!matrix[rc]) matrix[rc] = {};
            if (!_integratedRolePermsCache[rc]) _integratedRolePermsCache[rc] = new Set();
            _integratedRolePermsCache[rc].add(pc);
            const parts = pc.split('.');
            if (parts.length === 2) {
                const mod = parts[0];
                const act = parts[1].toLowerCase();
                if (!matrix[rc][mod]) matrix[rc][mod] = {};
                matrix[rc][mod][act] = true;
            }
        });
        return { roles, modules: perms, matrix };
    };

    ReveAdminAPI.updateRolePermissionsBatch = async function (roleCode, changes = []) {
        if (!isIntegratedMode() && _origUpdateRolePermissionsBatch) return _origUpdateRolePermissionsBatch(roleCode, changes);
        if (!_integratedRolePermsCache[roleCode]) {
            await ReveAdminAPI.getAdminRolesAndMatrix();
        }
        const permSet = new Set(_integratedRolePermsCache[roleCode] || []);
        (Array.isArray(changes) ? changes : []).forEach(c => {
            const code = `${String(c.moduleKey || '').toUpperCase()}.${String(c.actionKey || '').toUpperCase()}`;
            if (c.allowed) permSet.add(code);
            else permSet.delete(code);
        });
        return adminBackendFetch('/api/admin/roles/' + encodeURIComponent(roleCode) + '/permissions', {
            method: 'PUT',
            body: JSON.stringify({ permissionCodes: Array.from(permSet) })
        });
    };

    ReveAdminAPI.getAuditLogsFiltered = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetAuditLogsFiltered) return _origGetAuditLogsFiltered(filters);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 20));
        const pageData = await adminBackendFetch('/api/admin/audit-logs' + _qs({
            module: filters.module && filters.module !== 'ALL' ? filters.module : undefined,
            action: filters.action && filters.action !== 'ALL' ? filters.action : undefined,
            q: filters.search || filters.q,
            page: page - 1,
            size: pageSize
        }));
        const items = Array.isArray(pageData?.items) ? pageData.items : [];
        const total = Number(pageData?.total !== undefined ? pageData.total : items.length);
        const data = items.map(l => ({
            id: l.id,
            createdAt: l.created_at,
            timestamp: l.created_at,
            username: l.actor_username || 'system',
            actorName: l.actor_username || 'Hệ thống',
            fullName: l.actor_username || 'Hệ thống',
            role: l.actor_role_snapshot || 'SYSTEM',
            action: l.action,
            actionDesc: l.reason || l.action || '',
            detail: l.reason || '',
            module: l.entity_type,
            entityType: l.entity_type,
            targetType: l.entity_type,
            entityId: l.entity_id,
            targetId: l.entity_id,
            targetName: l.entity_name_snapshot || l.entity_id,
            branchCode: l.branch_code || 'ALL',
            scopeSnapshot: l.branch_code ? { scopeType: 'BRANCH', branchCode: l.branch_code } : { scopeType: 'GLOBAL' },
            status: l.result_status || 'SUCCESS',
            resultStatus: l.result_status || 'SUCCESS',
            result: l.result_status || 'SUCCESS',
            details: l.reason || '',
            reason: (l.result_status && l.result_status !== 'SUCCESS') ? (l.reason || '') : '',
            beforeValue: l.before_data || null,
            afterValue: l.after_data || null
        }));
        const actorsMap = new Map();
        data.forEach(d => {
            if (d.username && !actorsMap.has(d.username)) {
                actorsMap.set(d.username, { username: d.username, fullName: d.actorName });
            }
        });
        return {
            data,
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
            actors: Array.from(actorsMap.values()),
            kpis: {
                totalAll: total,
                successCount: data.filter(d => d.status === 'SUCCESS').length,
                blockedCount: data.filter(d => d.status !== 'SUCCESS').length,
                securityFinanceCount: data.filter(d => d.module === 'SYSTEM' || d.module === 'FINANCE_BI').length,
                otherCount: 0
            }
        };
    };

    ReveAdminAPI.getSettings = async function () {
        return adminBackendFetch('/api/admin/settings');
    };

    ReveAdminAPI.saveSettings = async function (payload) {
        if (!isIntegratedMode() && _origSaveSettings) return _origSaveSettings(payload);
        return adminBackendFetch('/api/admin/settings', {
            method: 'PUT',
            body: JSON.stringify(payload || {})
        });
    };

    // Finance, BI Dashboard & DSS Integration (FE-INT-03B)
    const _origEnsureCostsLoaded = ReveAdminAPI.ensureCostsLoaded ? ReveAdminAPI.ensureCostsLoaded.bind(ReveAdminAPI) : null;
    const _origGetPnlReport = ReveAdminAPI.getPnlReport ? ReveAdminAPI.getPnlReport.bind(ReveAdminAPI) : null;
    const _origGetBranchBenchmark = ReveAdminAPI.getBranchBenchmark ? ReveAdminAPI.getBranchBenchmark.bind(ReveAdminAPI) : null;
    const _origGetOperatingExpenses = ReveAdminAPI.getOperatingExpenses ? ReveAdminAPI.getOperatingExpenses.bind(ReveAdminAPI) : null;
    const _origAddOperatingExpense = ReveAdminAPI.addOperatingExpense ? ReveAdminAPI.addOperatingExpense.bind(ReveAdminAPI) : null;
    const _origGetProductMargins = ReveAdminAPI.getProductMargins ? ReveAdminAPI.getProductMargins.bind(ReveAdminAPI) : null;
    const _origGetDashboardStats = ReveAdminAPI.getDashboardStats ? ReveAdminAPI.getDashboardStats.bind(ReveAdminAPI) : null;
    const _origGetReportsData = ReveAdminAPI.getReportsData ? ReveAdminAPI.getReportsData.bind(ReveAdminAPI) : null;
    const _origGetDssRecommendations = ReveAdminAPI.getDssRecommendations ? ReveAdminAPI.getDssRecommendations.bind(ReveAdminAPI) : null;

    function _resolveFinanceRange(periodKey = 'this_month', scope = {}) {
        if (scope && scope.fromDate && scope.toDate && (periodKey === 'custom' || scope.useCustomDates)) {
            return { from: scope.fromDate, to: scope.toDate, label: `${scope.fromDate} → ${scope.toDate}` };
        }
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = now.getMonth() + 1;
        const pad2 = n => String(n).padStart(2, '0');
        const today = `${yyyy}-${pad2(mm)}-${pad2(now.getDate())}`;
        if (periodKey === 'all_time' || periodKey === 'all') {
            return { from: undefined, to: undefined, label: 'Toàn thời gian' };
        }
        if (periodKey === 'today') {
            return { from: today, to: today, label: 'Hôm nay' };
        }
        if (periodKey === 'last_month') {
            const pm = mm === 1 ? 12 : mm - 1;
            const py = mm === 1 ? yyyy - 1 : yyyy;
            const lastDay = new Date(py, pm, 0).getDate();
            return { from: `${py}-${pad2(pm)}-01`, to: `${py}-${pad2(pm)}-${pad2(lastDay)}`, label: `Tháng ${pm}/${py}` };
        }
        if (periodKey === 'this_quarter' || periodKey === 'quarter') {
            const qStartMonth = Math.floor((mm - 1) / 3) * 3 + 1;
            return { from: `${yyyy}-${pad2(qStartMonth)}-01`, to: today, label: `Quý ${Math.floor((mm - 1) / 3) + 1}/${yyyy}` };
        }
        if (periodKey === 'this_year' || periodKey === 'year') {
            return { from: `${yyyy}-01-01`, to: today, label: `Năm ${yyyy}` };
        }
        return { from: `${yyyy}-${pad2(mm)}-01`, to: today, label: `Tháng ${mm}/${yyyy}` };
    }

    let _expenseCatsCache = [];
    ReveAdminAPI.ensureCostsLoaded = async function () {
        if (!isIntegratedMode() && _origEnsureCostsLoaded) return _origEnsureCostsLoaded();
        if (_expenseCatsCache.length === 0) {
            try {
                const cats = await adminBackendFetch('/api/admin/finance/expense-categories');
                _expenseCatsCache = Array.isArray(cats) ? cats : [];
            } catch (_) {
                _expenseCatsCache = [];
            }
        }
        return { expense_categories: _expenseCatsCache };
    };

    ReveAdminAPI.getExpenseCategories = async function () {
        const res = await ReveAdminAPI.ensureCostsLoaded();
        return res.expense_categories || [];
    };

    ReveAdminAPI.getPnlReport = async function (branchCode = 'ALL', periodKey = 'this_month') {
        if (!isIntegratedMode() && _origGetPnlReport) return _origGetPnlReport(branchCode, periodKey);
        const { from, to, label } = _resolveFinanceRange(periodKey);
        const effBranch = (branchCode && branchCode !== 'ALL' && branchCode !== 'all' && !String(branchCode).startsWith('MARKET:') && branchCode !== 'HQ')
            ? branchCode
            : undefined;
        const pnl = await adminBackendFetch('/api/admin/finance/pnl' + _qs({ branchCode: effBranch, from, to }));
        const preTaxRev = Number(pnl?.pre_tax_revenue || 0);
        const completedOrders = Number(pnl?.completed_orders || 0);
        const netRevInclVat = Number(pnl?.net_revenue || 0);
        const cogs = Number(pnl?.cogs || 0);
        const opex = Number(pnl?.opex || 0);
        const grossProfit = Number(pnl?.grossProfit ?? (preTaxRev - cogs));
        const operatingProfit = Number(pnl?.operatingProfit ?? pnl?.netProfit ?? (grossProfit - opex));
        const grossMarginPct = preTaxRev > 0 ? Number(((grossProfit / preTaxRev) * 100).toFixed(2)) : 0;
        const opexRatioPct = preTaxRev > 0 ? Number(((opex / preTaxRev) * 100).toFixed(2)) : 0;
        const opMarginPct = preTaxRev > 0 ? Number(((operatingProfit / preTaxRev) * 100).toFixed(2)) : 0;
        return {
            branch_code: branchCode,
            scope_name: branchCode === 'ALL' ? 'Toàn chuỗi Rêve Café & Tea' : branchCode,
            period_key: periodKey,
            period_label: label,
            anchor_date: to || new Date().toISOString().slice(0, 10),
            completed_orders: completedOrders,
            aov: completedOrders > 0 ? Math.round(preTaxRev / completedOrders) : 0,
            gross_sales: Number(pnl?.gross_revenue || 0),
            gross_order_value: Number(pnl?.gross_order_value || 0),
            net_revenue: preTaxRev,
            net_revenue_incl_vat: netRevInclVat,
            pre_tax_revenue: preTaxRev,
            vat_collected: Number(pnl?.vat_collected || 0),
            refunds_and_returns: Number(pnl?.refunds_and_returns || 0),
            unpaid_completed_amount: Number(pnl?.unpaid_completed_amount || 0),
            pending_unpaid_amount: Number(pnl?.pending_unpaid_amount || 0),
            cash_collected: Number(pnl?.cash_collected || 0),
            cogs,
            cancellation_waste_cogs: Number(pnl?.cancellation_waste_cogs || 0),
            gross_profit: grossProfit,
            gross_margin_pct: grossMarginPct,
            total_opex: opex,
            opex_ratio_pct: opexRatioPct,
            profit_after_opex: operatingProfit,
            operating_profit: operatingProfit,
            operating_margin_pct: opMarginPct,
            opex_by_category: {},
            health_status: operatingProfit < 0 ? 'Cần kiểm soát chi phí' : (opMarginPct >= 15 ? 'Ổn định' : 'Biên lợi nhuận mỏng'),
            health_badge: operatingProfit < 0 ? 'danger' : (opMarginPct >= 15 ? 'success' : 'warning')
        };
    };

    ReveAdminAPI.getBranchBenchmark = async function (periodKey = 'this_month') {
        if (!isIntegratedMode() && _origGetBranchBenchmark) return _origGetBranchBenchmark(periodKey);
        const { from, to } = _resolveFinanceRange(periodKey);
        const res = await adminBackendFetch('/api/admin/finance/benchmark' + _qs({ from, to }));
        const rawBranches = Array.isArray(res?.branches) ? res.branches : [];
        const marketSummaries = {
            HCM: { name: 'TP. Hồ Chí Minh', stores: [], net_rev: 0, profit: 0, opex: 0 },
            HN: { name: 'Hà Nội', stores: [], net_rev: 0, profit: 0, opex: 0 },
            DN: { name: 'Đà Nẵng', stores: [], net_rev: 0, profit: 0, opex: 0 }
        };
        const branches = rawBranches.map(b => {
            const netRev = Number(b.pre_tax_revenue ?? b.net_revenue ?? 0);
            const cogs = Number(b.cogs || 0);
            const opex = Number(b.total_opex || 0);
            const grossProfit = netRev - cogs;
            const operatingProfit = grossProfit - opex;
            const row = {
                branch_id: b.branch_id,
                branch_code: b.branch_code,
                branch_name: b.branch_name,
                market_code: b.market_code,
                completed_orders: Number(b.completed_orders || 0),
                net_revenue: netRev,
                cogs,
                gross_profit: grossProfit,
                gross_margin_pct: netRev > 0 ? Number(((grossProfit / netRev) * 100).toFixed(2)) : 0,
                total_opex: opex,
                profit_after_opex: operatingProfit,
                operating_margin_pct: netRev > 0 ? Number(((operatingProfit / netRev) * 100).toFixed(2)) : 0,
                health_status: operatingProfit < 0 ? 'Lỗ hoạt động' : 'Ổn định',
                health_badge: operatingProfit < 0 ? 'danger' : 'success'
            };
            if (marketSummaries[b.market_code]) {
                marketSummaries[b.market_code].stores.push(row);
                marketSummaries[b.market_code].net_rev += netRev;
                marketSummaries[b.market_code].profit += operatingProfit;
                marketSummaries[b.market_code].opex += opex;
            }
            return row;
        });
        branches.sort((a, b) => b.profit_after_opex - a.profit_after_opex);
        const totalNet = branches.reduce((s, b) => s + b.net_revenue, 0);
        const totalCogs = branches.reduce((s, b) => s + b.cogs, 0);
        const totalOpex = branches.reduce((s, b) => s + b.total_opex, 0);
        const totalOrders = branches.reduce((s, b) => s + b.completed_orders, 0);
        const consolidated = {
            completed_orders: totalOrders,
            net_revenue: totalNet,
            cogs: totalCogs,
            gross_profit: totalNet - totalCogs,
            total_opex: totalOpex,
            profit_after_opex: totalNet - totalCogs - totalOpex
        };
        return { branches, consolidated, market_summaries: marketSummaries, hq_opex: 0 };
    };

    ReveAdminAPI.getOperatingExpenses = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetOperatingExpenses) return _origGetOperatingExpenses(filters);
        const effBranch = (filters.branchCode && filters.branchCode !== 'ALL' && filters.branchCode !== 'all' && !String(filters.branchCode).startsWith('MARKET:') && filters.branchCode !== 'HQ')
            ? filters.branchCode
            : undefined;
        const pageData = await adminBackendFetch('/api/admin/finance/expenses' + _qs({ branchCode: effBranch, page: 0, size: 100 }));
        let items = (Array.isArray(pageData?.items) ? pageData.items : []).map(e => ({
            id: e.id,
            expense_code: e.expense_code,
            branch_id: e.branch_id,
            branch_code: e.branch_code || 'HQ',
            category_id: e.category_id,
            category_code: e.category_name || String(e.category_id || ''),
            category_name: e.category_name || 'Chi phí vận hành',
            cost_nature: e.cost_nature || 'DIRECT_STORE',
            incurred_date: e.incurred_date,
            expense_month: e.expense_month,
            amount: Number(e.amount || 0),
            description: e.description || '',
            approval_status: e.approval_status || 'DRAFT'
        }));
        if (filters.costNature && filters.costNature !== 'ALL') {
            items = items.filter(e => e.cost_nature === filters.costNature);
        }
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            items = items.filter(e =>
                String(e.expense_code || '').toLowerCase().includes(q) ||
                String(e.description || '').toLowerCase().includes(q)
            );
        }
        const totalAmount = items.reduce((s, e) => s + e.amount, 0);
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 15));
        const start = (page - 1) * pageSize;
        return {
            data: items.slice(start, start + pageSize),
            total: items.length,
            totalAmount,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(items.length / pageSize))
        };
    };

    ReveAdminAPI.addOperatingExpense = async function (formData = {}) {
        if (!isIntegratedMode() && _origAddOperatingExpense) return _origAddOperatingExpense(formData);
        const cats = await ReveAdminAPI.getExpenseCategories();
        const cat = cats.find(c => c.code === formData.categoryCode || String(c.id) === String(formData.categoryId)) || cats[0];
        let branchId = null;
        if (formData.branchCode && formData.branchCode !== 'HQ' && formData.branchCode !== 'ALL') {
            const branches = await ReveAdminAPI.getBranches();
            const found = (Array.isArray(branches) ? branches : []).find(b => b.code === formData.branchCode || b.branch_code === formData.branchCode);
            if (found) branchId = found.id;
        }
        const created = await adminBackendFetch('/api/admin/finance/expenses', {
            method: 'POST',
            body: JSON.stringify({
                categoryId: cat ? cat.id : 1,
                costNature: formData.costNature || (branchId ? 'DIRECT_STORE' : 'HQ_SHARED'),
                branchId,
                incurredDate: formData.incurredDate,
                amount: Number(formData.amount || 0),
                description: formData.description || ''
            })
        });
        return { success: true, expense: { ...created, expense_code: created?.expenseCode } };
    };

    ReveAdminAPI.getProductMargins = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetProductMargins) return _origGetProductMargins(filters);
        const rows = await adminBackendFetch('/api/admin/finance/product-margins');
        let list = (Array.isArray(rows) ? rows : []).map(r => ({
            product_id: r.product_id,
            code: r.sku_code || r.product_code,
            name: r.product_name,
            category: r.category_name || 'Đồ uống',
            size: r.size_code || 'M',
            selling_price: Number(r.selling_price || 0),
            cogs: Number(r.unit_cogs || r.cogs || 0),
            gross_margin_pct: Number(r.gross_margin_pct || 0),
            units_sold: Number(r.units_sold || 0),
            revenue: Number(r.net_revenue || 0)
        }));
        if (filters.search) {
            const q = String(filters.search).toLowerCase();
            list = list.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.code || '').toLowerCase().includes(q));
        }
        const page = Math.max(1, Number(filters.page || 1));
        const pageSize = Math.max(1, Number(filters.pageSize || 15));
        const start = (page - 1) * pageSize;
        return { data: list.slice(start, start + pageSize), total: list.length, page, pageSize, totalPages: Math.max(1, Math.ceil(list.length / pageSize)) };
    };

    ReveAdminAPI.getDashboardStats = async function (dateRange = 'month', scope = {}) {
        if (!isIntegratedMode() && _origGetDashboardStats) return _origGetDashboardStats(dateRange, scope);
        const { from, to, label } = _resolveFinanceRange(dateRange === 'month' ? 'this_month' : dateRange, { ...scope, useCustomDates: dateRange === 'custom' });
        const market = scope.marketId && scope.marketId !== 'all' ? scope.marketId : undefined;
        const branch = scope.branchCode && scope.branchCode !== 'all' ? scope.branchCode : undefined;
        const dash = await adminBackendFetch('/api/admin/bi/dashboard' + _qs({ from, to, market, branch }));
        const k = dash?.kpi || {};
        const preTaxRev = Number(k.pre_tax_revenue ?? k.net_revenue ?? 0);
        const cogs = Number(k.total_cogs || 0);
        const grossProfit = preTaxRev - cogs;
        const totalOrders = Number(k.total_orders || 0);
        const completedOrders = Number(k.completed_orders || 0);
        const cancelledOrders = Number(k.cancelled_orders || 0);
        let totalOpex = null;
        let profitAfterOpex = null;
        let benchmarkBranches = [];
        try {
            const pnl = await adminBackendFetch('/api/admin/finance/pnl' + _qs({ branchCode: branch, from, to }));
            totalOpex = Number(pnl?.opex || 0);
            profitAfterOpex = Number(pnl?.operatingProfit ?? pnl?.netProfit ?? (grossProfit - totalOpex));
        } catch (_) {}
        try {
            const bm = await adminBackendFetch('/api/admin/finance/benchmark' + _qs({ from, to }));
            benchmarkBranches = Array.isArray(bm?.branches) ? bm.branches : [];
        } catch (_) {}
        let lowStockCount = 0;
        let expiringBatchesCount = 0;
        try {
            const dss = await adminBackendFetch('/api/admin/dss/actions' + _qs({ branch }));
            lowStockCount = Array.isArray(dss?.lowStockAlerts) ? dss.lowStockAlerts.length : 0;
            expiringBatchesCount = Array.isArray(dss?.expiredAlerts)
                ? dss.expiredAlerts.reduce((sum, e) => sum + Number(e.expired_batches || 1), 0)
                : 0;
        } catch (_) {}
        let topProductRows = [];
        try {
            const pm = await adminBackendFetch('/api/admin/finance/product-margins');
            topProductRows = (Array.isArray(pm) ? pm : []).filter(p => Number(p.units_sold || 0) > 0).slice(0, 5);
        } catch (_) {}
        const byBranch = Array.isArray(dash?.byBranch) ? dash.byBranch : [];
        const byChannel = Array.isArray(dash?.byChannel) ? dash.byChannel : [];
        const sumChannelRev = byChannel.reduce((s, c) => s + Number(c.net_revenue || 0), 0);
        const bmMap = new Map(benchmarkBranches.map(b => [b.branch_code, b]));
        const mergedBranches = byBranch.map(b => {
            const bm = bmMap.get(b.branch_code) || {};
            const nr = Number(bm.pre_tax_revenue ?? bm.net_revenue ?? b.net_revenue ?? 0);
            const cogsVal = Number(bm.cogs || 0);
            const opexVal = Number(bm.total_opex || 0);
            const gp = nr - cogsVal;
            const op = gp - opexVal;
            return {
                branch_code: b.branch_code,
                branch_name: b.branch_name,
                market_code: b.market_code,
                market_name: b.market_code,
                orders: Number(bm.completed_orders ?? b.order_count ?? 0),
                completed_orders: Number(bm.completed_orders ?? b.order_count ?? 0),
                net_revenue: nr,
                cogs: cogsVal,
                gross_profit: gp,
                opex: opexVal,
                total_opex: opexVal,
                profit_after_opex: op,
                gross_margin_pct: nr > 0 ? Number(((gp / nr) * 100).toFixed(1)) : 0,
                operating_margin_pct: nr > 0 ? Number(((op / nr) * 100).toFixed(1)) : 0
            };
        });
        const tsLabels = mergedBranches.map(b => b.branch_code);
        const tsRevs = mergedBranches.map(b => b.net_revenue);
        const tsGp = mergedBranches.map(b => b.gross_profit);
        const tsOp = mergedBranches.map(b => b.profit_after_opex);
        const tsOrders = mergedBranches.map(b => b.orders);
        return {
            periodLabel: label,
            granularity: scope.granularity || 'day',
            summary: {
                totalRevenue: preTaxRev,
                netRevenueInclVat: Number(k.net_revenue || 0),
                grossRevenue: Number(k.gross_revenue || 0),
                vatAmount: Number(k.vat_amount || 0),
                totalSubtotal: Number(k.gross_revenue || 0),
                totalDiscount: 0,
                totalShipping: 0,
                refundedAmount: Number(k.refunds_and_returns || 0),
                totalRefunded: Number(k.total_refunded || 0),
                totalReturned: Number(k.total_returned || 0),
                activeOrders: completedOrders,
                totalOrders,
                cancelledOrdersCount: cancelledOrders,
                cancelRatePct: totalOrders > 0 ? Number(((cancelledOrders / totalOrders) * 100).toFixed(1)) : 0,
                estimatedCOGS: cogs,
                grossProfit,
                profitMargin: preTaxRev > 0 ? Number(((grossProfit / preTaxRev) * 100).toFixed(1)) : 0,
                totalOpex: totalOpex ?? 0,
                profitAfterOpex,
                operatingMargin: (profitAfterOpex !== null && preTaxRev > 0) ? Number(((profitAfterOpex / preTaxRev) * 100).toFixed(1)) : 0,
                todayRevenue: preTaxRev,
                aov: completedOrders > 0 ? Math.round(preTaxRev / completedOrders) : 0,
                totalCustomers: 0,
                momGrowthPct: null
            },
            branchSummary: mergedBranches,
            channelSummary: byChannel.map(c => {
                const nr = Number(c.net_revenue || 0);
                const ord = Number(c.order_count || 0);
                return {
                    channel_code: c.channel_code,
                    channel_name: c.channel_name,
                    orders: ord,
                    net_revenue: nr,
                    share_pct: sumChannelRev > 0 ? Number(((nr / sumChannelRev) * 100).toFixed(1)) : 0,
                    aov: ord > 0 ? Math.round(nr / ord) : 0
                };
            }),
            charts: {
                timeSeries: {
                    labels: tsLabels,
                    revenues: tsRevs,
                    grossProfits: tsGp,
                    operatingProfits: tsOp,
                    ordersCount: tsOrders
                },
                statusDistribution: {
                    labels: byChannel.map(c => c.channel_name || c.channel_code),
                    revenues: byChannel.map(c => Number(c.net_revenue || 0)),
                    counts: byChannel.map(c => Number(c.order_count || 0)),
                    colors: ['#8C292E', '#C49A6C', '#2E7D32', '#1565C0']
                },
                topProducts: {
                    labels: topProductRows.map(p => p.product_name || p.sku_code),
                    quantities: topProductRows.map(p => Number(p.units_sold || 0)),
                    revenues: topProductRows.map(p => Number(p.net_revenue || 0))
                },
                revenueTrend: { labels: tsLabels, data: tsRevs }
            },
            alerts: { lowStockCount, expiringBatchesCount, endingPromosCount: 0 }
        };
    };

    ReveAdminAPI.getReportsData = async function (period = 'month', scope = {}) {
        if (!isIntegratedMode() && _origGetReportsData) return _origGetReportsData(period, scope);
        const stats = await ReveAdminAPI.getDashboardStats(period, scope);
        const margins = await ReveAdminAPI.getProductMargins({ page: 1, pageSize: 100 });
        const branches = stats.branchSummary || [];
        const marketMap = new Map();
        const totalNet = branches.reduce((s, b) => s + Number(b.net_revenue || 0), 0);
        branches.forEach(b => {
            const mc = b.market_code || 'OTHER';
            if (!marketMap.has(mc)) {
                marketMap.set(mc, { market_code: mc, market_name: mc, branch_count: 0, completed_orders: 0, net_revenue: 0, gross_profit: 0 });
            }
            const m = marketMap.get(mc);
            m.branch_count += 1;
            m.completed_orders += Number(b.completed_orders || 0);
            m.net_revenue += Number(b.net_revenue || 0);
            m.gross_profit += Number(b.gross_profit || 0);
        });
        const markets = Array.from(marketMap.values()).map(m => ({
            ...m,
            share_pct: totalNet > 0 ? Number(((m.net_revenue / totalNet) * 100).toFixed(1)) : 0,
            gross_margin_pct: m.net_revenue > 0 ? Number(((m.gross_profit / m.net_revenue) * 100).toFixed(1)) : 0,
            avg_rev_per_branch: m.branch_count > 0 ? Math.round(m.net_revenue / m.branch_count) : 0,
            avg_orders_per_branch: m.branch_count > 0 ? Math.round(m.completed_orders / m.branch_count) : 0
        }));
        let vouchersList = [];
        try {
            const rawVouchers = await adminBackendFetch('/api/admin/vouchers');
            vouchersList = (Array.isArray(rawVouchers) ? rawVouchers : []).map(v => ({
                code: v.code,
                name: v.name,
                discount_type: v.discount_type,
                discount_value: Number(v.discount_value || 0),
                usage_count: Number(v.confirmed_usage_count ?? v.used_count ?? 0),
                total_discount_given: Number(v.total_discount_given || 0)
            }));
        } catch (_) {}
        return {
            stats,
            anchorDate: scope.toDate || new Date().toISOString().slice(0, 10),
            categories: [],
            products: margins.data || [],
            branches,
            markets,
            channels: stats.channelSummary || [],
            fulfillments: [],
            vouchers: vouchersList,
            customersSummary: { totalCustomers: 0, activeInScopeCount: 0, repeatCount: 0, repeatRate: 0, identifiedOrdersCount: 0, segments: [] },
            calendarEvents: [],
            timeseries: stats.charts.timeSeries
        };
    };

    const _origGetDecisionSupportData = ReveAdminAPI.getDecisionSupportData ? ReveAdminAPI.getDecisionSupportData.bind(ReveAdminAPI) : null;
    ReveAdminAPI.getDecisionSupportData = async function (scope = {}) {
        if (!isIntegratedMode() && _origGetDecisionSupportData) return _origGetDecisionSupportData(scope);
        const rec = await ReveAdminAPI.getDssRecommendations({ branchCode: scope.branchCode });
        return {
            peakHour: { label: '—', avg_orders: 0, avg_revenue: 0 },
            offPeakHour: { label: '—', avg_orders: 0, avg_revenue: 0 },
            hourlySeries: [],
            branchPeaks: [],
            findings: rec.findings || []
        };
    };

    ReveAdminAPI.getDssRecommendations = async function (filters = {}) {
        if (!isIntegratedMode() && _origGetDssRecommendations) return _origGetDssRecommendations(filters);
        const branch = filters.branchCode && filters.branchCode !== 'ALL' && filters.branchCode !== 'all' ? filters.branchCode : undefined;
        const actionsRes = await adminBackendFetch('/api/admin/dss/actions' + _qs({ branch }));
        const lowStock = Array.isArray(actionsRes?.lowStockAlerts) ? actionsRes.lowStockAlerts : [];
        const expired = Array.isArray(actionsRes?.expiredAlerts) ? actionsRes.expiredAlerts : [];
        const findings = [
            ...lowStock.map((a, idx) => ({
                id: `DSS-LOW-${a.branch_code}-${a.item_code}-${idx}`,
                group: 'INVENTORY_SUPPLIERS',
                groupLabel: 'Tồn kho & NCC',
                priority: 'HIGH',
                nature: 'RULE_BASED_FINDING',
                title: `Tồn kho thấp: ${a.item_name} (${a.branch_code})`,
                targetObject: `${a.item_name} · ${a.branch_code}`,
                periodLabel: 'Thời điểm hiện tại',
                evidenceMetric: 'Tồn khả dụng',
                evidenceValue: `Khả dụng ${a.available_qty} <= ngưỡng ${a.min_stock_threshold}`,
                criteria: 'available_qty <= min_stock_threshold',
                factorsToVerify: 'Đơn đặt hàng đang giao (PO) và nhu cầu ca tiếp theo',
                recommendation: `Đề xuất tạo phiếu nhập hàng bổ sung cho ${a.item_name} tại ${a.branch_code}`,
                targetView: 'inventory',
                description: `Khả dụng ${a.available_qty} <= ngưỡng tối thiểu ${a.min_stock_threshold}.`,
                status: 'OPEN'
            })),
            ...expired.map((e, idx) => ({
                id: `DSS-EXP-${e.branch_code}-${e.item_code}-${idx}`,
                group: 'INVENTORY_SUPPLIERS',
                groupLabel: 'Tồn kho & NCC',
                priority: 'HIGH',
                nature: 'RULE_BASED_FINDING',
                title: `Hàng hết hạn: ${e.item_name} (${e.branch_code})`,
                targetObject: `${e.item_name} · ${e.branch_code}`,
                periodLabel: 'Thời điểm hiện tại',
                evidenceMetric: 'Giá trị tồn hư hỏng',
                evidenceValue: `${e.expired_batches} lô hết hạn · ${Number(e.expired_value || 0).toLocaleString('vi-VN')} đ`,
                criteria: 'expired_at < CURRENT_DATE AND remaining_qty > 0',
                factorsToVerify: 'Kiểm kê thực tế lô hàng tại kho chi nhánh trước khi xuất hủy',
                recommendation: `Xuất hủy ${e.expired_batches} lô hết hạn (${Number(e.expired_value || 0).toLocaleString('vi-VN')} đ) và điều chỉnh định mức nhập`,
                targetView: 'inventory',
                description: `${e.expired_batches} lô hết hạn, giá trị tồn hư hỏng ${Number(e.expired_value || 0).toLocaleString('vi-VN')} đ.`,
                status: 'OPEN'
            }))
        ];
        return {
            rulesConfig: ReveAdminAPI.DSS_RULES_CONFIG || [],
            groupCoverage: [
                { group: 'INVENTORY_SUPPLIERS', label: 'Tồn kho & Hết hạn', status: 'FULL', note: `${lowStock.length} cảnh báo tồn thấp, ${expired.length} lô hết hạn` }
            ],
            findings,
            allFindingsCount: findings.length,
            recommendations: findings
        };
    };

    ReveAdminAPI.simulateBreakEven = async function (params = {}) {
        if (!isIntegratedMode()) {
            return ReveAdminAPI.calculateBreakEven ? ReveAdminAPI.calculateBreakEven(params) : { valid: false, reason: 'Unavailable' };
        }
        const fixedCost = Number(params.fixedCosts ?? params.fixedCost ?? 0);
        const avgPrice = Number(params.avgPrice ?? params.revenue ?? 0);
        const avgVarCost = Number(params.avgVarCost ?? params.variableCosts ?? 0);
        const res = await adminBackendFetch('/api/admin/dss/simulate', {
            method: 'POST',
            body: JSON.stringify({ fixedCost, avgPrice, avgVarCost })
        });
        if (!res?.feasible) {
            return {
                valid: false,
                feasible: false,
                reason: res?.reason || 'NO_BREAK_EVEN_NON_POSITIVE_MARGIN',
                breakEvenUnits: null,
                breakEvenRevenue: null,
                unitContributionMargin: Number(res?.unitContributionMargin || 0)
            };
        }
        const units = Number(res.breakEvenUnits || 0);
        const beRev = Number(res.breakEvenRevenue || 0);
        const cmr = avgPrice > 0 ? ((Number(res.unitContributionMargin || 0) / avgPrice) * 100) : 0;
        return {
            valid: true,
            feasible: true,
            reason: res.reason,
            breakEvenUnits: units,
            breakEvenRevenue: beRev,
            contributionMarginRatioPct: Number(cmr.toFixed(1)),
            safetyMarginPct: 0,
            revenue: avgPrice,
            variableCosts: avgVarCost,
            fixedCosts: fixedCost,
            note: `Sản lượng hòa vốn: ${units.toLocaleString('vi-VN')} đơn vị (Doanh thu hòa vốn: ${beRev.toLocaleString('vi-VN')} đ)`
        };
    };

    // Gắn ReveAdminAPI vào global window
    window.ReveAdminAPI = ReveAdminAPI;

})();
