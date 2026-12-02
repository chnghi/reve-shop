# DB-02B — SƠ ĐỒ QUAN HỆ THỰC THỂ DATABASE V2 (ERD V2)

**Dự án:** Rêve Café & Tea  
**Tài liệu từ điển dữ liệu đi kèm:** [docs/REVE_DB_02B_DATABASE_V2_DESIGN.md](file:///d:/TMDT/Reve/docs/REVE_DB_02B_DATABASE_V2_DESIGN.md) | **Rà soát DB-02C:** [docs/REVE_DB_02C_REVIEW_AND_DECISIONS.md](file:///d:/TMDT/Reve/docs/REVE_DB_02C_REVIEW_AND_DECISIONS.md)  
**Phạm vi:** **65 bảng chính thức** thuộc 8 nhóm nghiệp vụ + lớp **5 Views / Materialized Views BI** (không tạo bảng Dashboard vật lý).  
**Quy ước đọc sơ đồ:**
- Trong từng sơ đồ nhóm nghiệp vụ, các bảng thuộc nhóm khác được đánh dấu bằng chú thích `%% Ref` (chỉ hiển thị khóa chính để tránh rối mắt nhưng vẫn bảo đảm đủ liên kết FK).
- Các thực thể có cặp cột `is_simulated` + `simulation_run_id` phân tách rõ dữ liệu giả lập lịch sử (`01/12/2024 – 30/11/2026`) gắn tới `SIMULATION_RUNS` với dữ liệu giao dịch thực tế.

---

## 0. SƠ ĐỒ ERD TỔNG THỂ DATABASE V2 (65 BẢNG)

Sơ đồ tổng thể dưới đây trình bày toàn bộ 65 bảng và mạng lưới khóa ngoại giữa 8 nhóm nghiệp vụ (chỉ hiển thị khóa chính/khóa ngoại cốt lõi để bảo đảm dễ đọc).

```mermaid
erDiagram
    %% ===== NHOM 1: DIA LY, THI TRUONG, CHI NHANH & KENH =====
    ADMINISTRATIVE_REGIONS { int id PK }
    ADMINISTRATIVE_UNITS { int id PK }
    PROVINCES { varchar code PK }
    WARDS { varchar code PK }
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    SALES_CHANNELS { bigint id PK }
    MARKET_CHANNELS { bigint id PK }
    BRANCH_DELIVERY_ZONES { bigint id PK }

    ADMINISTRATIVE_UNITS ||--o{ PROVINCES : "cap_tinh"
    ADMINISTRATIVE_UNITS ||--o{ WARDS : "cap_xa"
    PROVINCES ||--o{ WARDS : "co_phuong_xa"
    ADMINISTRATIVE_REGIONS ||--o{ MARKETS : "thuoc_vung"
    PROVINCES ||--o{ MARKETS : "tinh_trung_tam"
    MARKETS ||--o{ BRANCHES : "co_chi_nhanh"
    PROVINCES ||--o{ BRANCHES : "tinh_cn"
    WARDS ||--o{ BRANCHES : "xa_cn"
    MARKETS ||--o{ MARKET_CHANNELS : "kich_hoat_kenh"
    SALES_CHANNELS ||--o{ MARKET_CHANNELS : "duoc_mo"
    BRANCHES ||--o{ BRANCH_DELIVERY_ZONES : "phu_giao"
    WARDS ||--o{ BRANCH_DELIVERY_ZONES : "vung_phuong"

    %% ===== NHOM 2: DANH MUC, SAN PHAM, SKU & DINH GIA =====
    CATEGORIES { varchar id PK }
    PRODUCTS { bigint id PK }
    PRODUCT_SKUS { bigint id PK }
    TOPPINGS { varchar id PK }
    PRODUCT_ALLOWED_TOPPINGS { bigint product_id PK,FK }
    PRICE_BOOKS { bigint id PK }
    PRICE_BOOK_ITEMS { bigint id PK }
    BRANCH_CATALOG_AVAILABILITY { bigint id PK }

    CATEGORIES ||--o{ PRODUCTS : "phan_loai"
    PRODUCTS ||--o{ PRODUCT_SKUS : "gom_sku"
    PRODUCTS ||--o{ PRODUCT_ALLOWED_TOPPINGS : "chon_topping"
    TOPPINGS ||--o{ PRODUCT_ALLOWED_TOPPINGS : "gan_mon"
    MARKETS ||--o{ PRICE_BOOKS : "gia_thi_truong"
    BRANCHES ||--o{ PRICE_BOOKS : "gia_chi_nhanh"
    SALES_CHANNELS ||--o{ PRICE_BOOKS : "gia_kenh"
    PRICE_BOOKS ||--o{ PRICE_BOOK_ITEMS : "dong_gia"
    PRODUCT_SKUS ||--o{ PRICE_BOOK_ITEMS : "dinh_gia_sku"
    TOPPINGS ||--o{ PRICE_BOOK_ITEMS : "dinh_gia_topping"
    BRANCHES ||--o{ BRANCH_CATALOG_AVAILABILITY : "bat_tat_cn"
    SALES_CHANNELS ||--o{ BRANCH_CATALOG_AVAILABILITY : "theo_kenh"
    PRODUCT_SKUS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_sku"
    TOPPINGS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_topping"

    %% ===== NHOM 3: KHO CHI NHANH, NGUYEN LIEU, LO & BOM =====
    SUPPLIERS { bigint id PK }
    INVENTORY_ITEMS { bigint id PK }
    ITEM_UNIT_CONVERSIONS { bigint id PK }
    RECIPES { bigint id PK }
    RECIPE_ITEMS { bigint id PK }
    BRANCH_INVENTORY { bigint branch_id PK,FK }
    INVENTORY_BATCHES { bigint id PK }
    PURCHASE_ORDERS { bigint id PK }
    PURCHASE_ORDER_ITEMS { bigint id PK }
    STOCK_TRANSFERS { bigint id PK }
    STOCK_TRANSFER_ITEMS { bigint id PK }
    INVENTORY_RESERVATIONS { bigint id PK }
    INVENTORY_TRANSACTIONS { bigint id PK }

    SUPPLIERS ||--o{ INVENTORY_ITEMS : "cung_ung_mac_dinh"
    INVENTORY_ITEMS ||--o{ ITEM_UNIT_CONVERSIONS : "quy_doi_dvt"
    PRODUCT_SKUS ||--o{ RECIPES : "dinh_muc_sku"
    TOPPINGS ||--o{ RECIPES : "dinh_muc_topping"
    RECIPES ||--o{ RECIPE_ITEMS : "gom_vat_tu"
    INVENTORY_ITEMS ||--o{ RECIPE_ITEMS : "tieu_hao"
    BRANCHES ||--o{ BRANCH_INVENTORY : "ton_chi_nhanh"
    INVENTORY_ITEMS ||--o{ BRANCH_INVENTORY : "du_lieu_ton"
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "ncc_nhap"
    BRANCHES ||--o{ PURCHASE_ORDERS : "nhap_tai_cn"
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : "dong_nhap"
    INVENTORY_ITEMS ||--o{ PURCHASE_ORDER_ITEMS : "vat_tu_nhap"
    BRANCHES ||--o{ INVENTORY_BATCHES : "lo_tai_cn"
    INVENTORY_ITEMS ||--o{ INVENTORY_BATCHES : "theo_mat_hang"
    PURCHASE_ORDER_ITEMS ||--o{ INVENTORY_BATCHES : "sinh_lo_nhap"
    BRANCHES ||--o{ STOCK_TRANSFERS : "chuyen_kho"
    STOCK_TRANSFERS ||--o{ STOCK_TRANSFER_ITEMS : "dong_chuyen"
    INVENTORY_ITEMS ||--o{ STOCK_TRANSFER_ITEMS : "vat_tu_chuyen"
    INVENTORY_BATCHES ||--o{ STOCK_TRANSFER_ITEMS : "lo_xuat_fefo"
    STOCK_TRANSFER_ITEMS ||--o{ INVENTORY_BATCHES : "sinh_lo_nhan"
    BRANCHES ||--o{ INVENTORY_RESERVATIONS : "giu_tai_cn"
    INVENTORY_ITEMS ||--o{ INVENTORY_RESERVATIONS : "vat_tu_giu"
    BRANCHES ||--o{ INVENTORY_TRANSACTIONS : "so_cai_cn"
    INVENTORY_ITEMS ||--o{ INVENTORY_TRANSACTIONS : "bien_dong_item"
    INVENTORY_BATCHES ||--o{ INVENTORY_TRANSACTIONS : "bien_dong_lo"

    %% ===== NHOM 4: KHACH HANG, LOYALTY, VOUCHER, FLASH SALE & COMBO =====
    CUSTOMERS { bigint id PK }
    CUSTOMER_ADDRESSES { bigint id PK }
    LOYALTY_REWARD_ITEMS { bigint id PK }
    POINT_TRANSACTIONS { bigint id PK }
    VOUCHERS { varchar code PK }
    VOUCHER_SCOPES { bigint id PK }
    VOUCHER_USAGES { bigint id PK }
    FLASH_SALES { bigint id PK }
    FLASH_SALE_ITEMS { bigint id PK }
    COMBO_GROUPS { bigint id PK }
    COMBOS { bigint id PK }
    COMBO_GROUP_MAPPING { bigint combo_id PK,FK }
    COMBO_ITEMS { bigint id PK }

    MARKETS ||--o{ CUSTOMERS : "thi_truong_chinh"
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : "so_dia_chi"
    PROVINCES ||--o{ CUSTOMER_ADDRESSES : "tinh_kh"
    WARDS ||--o{ CUSTOMER_ADDRESSES : "xa_kh"
    PRODUCT_SKUS ||--o{ LOYALTY_REWARD_ITEMS : "qua_san_pham"
    VOUCHERS ||--o{ LOYALTY_REWARD_ITEMS : "qua_voucher"
    CUSTOMERS ||--o{ POINT_TRANSACTIONS : "so_cai_diem"
    LOYALTY_REWARD_ITEMS ||--o{ POINT_TRANSACTIONS : "doi_qua"
    VOUCHERS ||--o{ VOUCHER_SCOPES : "pham_vi"
    MARKETS ||--o{ VOUCHER_SCOPES : "theo_vung"
    BRANCHES ||--o{ VOUCHER_SCOPES : "theo_cn"
    SALES_CHANNELS ||--o{ VOUCHER_SCOPES : "theo_kenh"
    CATEGORIES ||--o{ VOUCHER_SCOPES : "theo_nhom"
    PRODUCTS ||--o{ VOUCHER_SCOPES : "theo_sp"
    PRODUCT_SKUS ||--o{ VOUCHER_SCOPES : "theo_sku"
    VOUCHERS ||--o{ VOUCHER_USAGES : "luot_dung"
    ORDERS ||--o{ VOUCHER_USAGES : "giu_voucher"
    CUSTOMERS ||--o{ VOUCHER_USAGES : "khach_giu_ma"
    MARKETS ||--o{ FLASH_SALES : "sale_vung"
    BRANCHES ||--o{ FLASH_SALES : "sale_cn"
    SALES_CHANNELS ||--o{ FLASH_SALES : "sale_kenh"
    FLASH_SALES ||--o{ FLASH_SALE_ITEMS : "chi_tiet_sale"
    PRODUCT_SKUS ||--o{ FLASH_SALE_ITEMS : "sku_sale"
    COMBOS ||--o{ COMBO_GROUP_MAPPING : "thuoc_nhom"
    COMBO_GROUPS ||--o{ COMBO_GROUP_MAPPING : "gom_combo"
    COMBOS ||--o{ COMBO_ITEMS : "thanh_phan"
    PRODUCT_SKUS ||--o{ COMBO_ITEMS : "mon_sku"
    COMBOS ||--o{ PRICE_BOOK_ITEMS : "dinh_gia_combo"
    COMBOS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_combo"

    %% ===== NHOM 5: DON HANG DA KENH & THANH TOAN =====
    ORDERS { bigint id PK }
    ORDER_ITEMS { bigint id PK }
    ORDER_ITEM_TOPPINGS { bigint id PK }
    ORDER_DISCOUNTS { bigint id PK }
    ORDER_PAYMENTS { bigint id PK }
    ORDER_STATUS_HISTORY { bigint id PK }

    BRANCHES ||--o{ ORDERS : "thuc_hien_don"
    MARKETS ||--o{ ORDERS : "don_thi_truong"
    SALES_CHANNELS ||--o{ ORDERS : "don_kenh"
    CUSTOMERS ||--o{ ORDERS : "dat_don"
    PROVINCES ||--o{ ORDERS : "giao_tinh"
    WARDS ||--o{ ORDERS : "giao_xa"
    ORDERS ||--o{ ORDER_ITEMS : "gom_dong_mon"
    ORDER_ITEMS ||--o{ ORDER_ITEMS : "mon_con_combo"
    PRODUCTS ||--o{ ORDER_ITEMS : "ref_product"
    PRODUCT_SKUS ||--o{ ORDER_ITEMS : "ref_sku"
    COMBOS ||--o{ ORDER_ITEMS : "ref_combo"
    PRICE_BOOKS ||--o{ ORDER_ITEMS : "ap_bang_gia_mon"
    FLASH_SALE_ITEMS ||--o{ ORDER_ITEMS : "ap_flash_sale"
    ORDER_ITEMS ||--o{ ORDER_ITEM_TOPPINGS : "kem_topping"
    TOPPINGS ||--o{ ORDER_ITEM_TOPPINGS : "ref_topping"
    PRICE_BOOKS ||--o{ ORDER_ITEM_TOPPINGS : "ap_bang_gia_tp"
    ORDERS ||--o{ ORDER_DISCOUNTS : "giam_gia_don"
    ORDER_ITEMS ||--o{ ORDER_DISCOUNTS : "giam_dong_mon"
    CUSTOMERS ||--o{ ORDER_DISCOUNTS : "khach_dung_km"
    VOUCHERS ||--o{ ORDER_DISCOUNTS : "ap_voucher"
    VOUCHER_USAGES ||--o| ORDER_DISCOUNTS : "xac_nhan_giam"
    POINT_TRANSACTIONS ||--o{ ORDER_DISCOUNTS : "ap_diem"
    ORDERS ||--o{ ORDER_PAYMENTS : "giao_dich_tien"
    ORDER_PAYMENTS ||--o{ ORDER_PAYMENTS : "hoan_tien_tu"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "lich_su_tt"
    ORDERS ||--o{ INVENTORY_RESERVATIONS : "giu_ton_don"
    ORDER_ITEMS ||--o{ INVENTORY_RESERVATIONS : "giu_ton_mon"
    ORDERS ||--o{ POINT_TRANSACTIONS : "tich_doi_diem"

    %% ===== NHOM 6: NHAN SU, CA LAM & CHI PHI VAN HANH =====
    EMPLOYEES { bigint id PK }
    EMPLOYEE_BRANCH_ASSIGNMENTS { bigint id PK }
    WORK_SHIFTS { bigint id PK }
    EMPLOYEE_SHIFT_LOGS { bigint id PK }
    EXPENSE_CATEGORIES { bigint id PK }
    OPERATING_EXPENSES { bigint id PK }

    EMPLOYEES ||--o{ EMPLOYEE_BRANCH_ASSIGNMENTS : "lich_su_phan_cong"
    BRANCHES ||--o{ EMPLOYEE_BRANCH_ASSIGNMENTS : "tiep_nhan_nv"
    BRANCHES ||--o{ WORK_SHIFTS : "mo_ca"
    WORK_SHIFTS ||--o{ EMPLOYEE_SHIFT_LOGS : "cham_cong_ca"
    EMPLOYEES ||--o{ EMPLOYEE_SHIFT_LOGS : "lam_ca"
    BRANCHES ||--o{ EMPLOYEE_SHIFT_LOGS : "chi_phi_ca_cn"
    WORK_SHIFTS ||--o{ ORDERS : "don_trong_ca"
    EMPLOYEES ||--o{ ORDERS : "thu_ngan_hoac_huy"
    EMPLOYEES ||--o{ ORDER_PAYMENTS : "xac_nhan_thu"
    EMPLOYEES ||--o{ ORDER_STATUS_HISTORY : "chuyen_tt"
    EMPLOYEES ||--o{ PRICE_BOOKS : "tao_bang_gia"
    EMPLOYEES ||--o{ RECIPES : "tao_cong_thuc"
    EMPLOYEES ||--o{ PURCHASE_ORDERS : "tao_duyet_nhap"
    EMPLOYEES ||--o{ STOCK_TRANSFERS : "tao_duyet_chuyen"
    EMPLOYEES ||--o{ INVENTORY_TRANSACTIONS : "thuc_hien_kho"
    EXPENSE_CATEGORIES ||--o{ OPERATING_EXPENSES : "nhom_chi_phi"
    MARKETS ||--o{ OPERATING_EXPENSES : "chi_phi_vung"
    BRANCHES ||--o{ OPERATING_EXPENSES : "chi_phi_cn"
    EMPLOYEES ||--o{ OPERATING_EXPENSES : "lap_duyet_chi"
    OPERATING_EXPENSES ||--o{ OPERATING_EXPENSES : "phan_bo_tu"

    %% ===== NHOM 7: MUA VU, SU KIEN, GIA LAP & MUC TIEU =====
    SIMULATION_RUNS { bigint id PK }
    DAILY_MARKET_WEATHER { bigint id PK }
    BUSINESS_CALENDAR_EVENTS { bigint id PK }
    BUSINESS_TARGETS { bigint id PK }

    EMPLOYEES ||--o{ SIMULATION_RUNS : "chay_kich_ban"
    SIMULATION_RUNS ||--o{ PURCHASE_ORDERS : "sinh_po"
    SIMULATION_RUNS ||--o{ STOCK_TRANSFERS : "sinh_chuyen_kho"
    SIMULATION_RUNS ||--o{ INVENTORY_TRANSACTIONS : "sinh_so_kho"
    SIMULATION_RUNS ||--o{ CUSTOMERS : "sinh_khach"
    SIMULATION_RUNS ||--o{ POINT_TRANSACTIONS : "sinh_diem"
    SIMULATION_RUNS ||--o{ ORDERS : "sinh_don_hang"
    SIMULATION_RUNS ||--o{ ORDER_PAYMENTS : "sinh_thanh_toan"
    SIMULATION_RUNS ||--o{ EMPLOYEES : "sinh_nhan_su"
    SIMULATION_RUNS ||--o{ WORK_SHIFTS : "sinh_ca_lam"
    SIMULATION_RUNS ||--o{ EMPLOYEE_SHIFT_LOGS : "sinh_cham_cong"
    SIMULATION_RUNS ||--o{ OPERATING_EXPENSES : "sinh_chi_phi"
    SIMULATION_RUNS ||--o{ DAILY_MARKET_WEATHER : "sinh_thoi_tiet"
    SIMULATION_RUNS ||--o{ BUSINESS_CALENDAR_EVENTS : "sinh_su_kien"
    SIMULATION_RUNS ||--o{ BUSINESS_TARGETS : "sinh_muc_tieu"
    MARKETS ||--o{ DAILY_MARKET_WEATHER : "thoi_tiet_ngay"
    MARKETS ||--o{ BUSINESS_CALENDAR_EVENTS : "su_kien_vung"
    MARKETS ||--o{ BUSINESS_TARGETS : "muc_tieu_vung"
    BRANCHES ||--o{ BUSINESS_TARGETS : "muc_tieu_cn"
    SALES_CHANNELS ||--o{ BUSINESS_TARGETS : "muc_tieu_kenh"
    EMPLOYEES ||--o{ BUSINESS_TARGETS : "lap_chi_tieu"

    %% ===== NHOM 8: TAI KHOAN, PHAN QUYEN & AUDIT LOG =====
    USER_ACCOUNTS { bigint id PK }
    ROLES { bigint id PK }
    PERMISSIONS { bigint id PK }
    ROLE_PERMISSIONS { bigint role_id PK,FK }
    USER_ROLE_SCOPES { bigint id PK }
    AUDIT_LOGS { bigint id PK }

    CUSTOMERS ||--o| USER_ACCOUNTS : "tk_khach"
    EMPLOYEES ||--o| USER_ACCOUNTS : "tk_nhan_vien"
    USER_ACCOUNTS ||--o{ USER_ROLE_SCOPES : "duoc_gan_quyen"
    ROLES ||--o{ USER_ROLE_SCOPES : "vai_tro"
    MARKETS ||--o{ USER_ROLE_SCOPES : "pham_vi_vung"
    BRANCHES ||--o{ USER_ROLE_SCOPES : "pham_vi_cn"
    ROLES ||--o{ ROLE_PERMISSIONS : "gom_quyen"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "thuoc_vai_tro"
    USER_ACCOUNTS ||--o{ AUDIT_LOGS : "ghi_nhat_ky"
    BRANCHES ||--o{ AUDIT_LOGS : "nhat_ky_tai_cn"
```

---

## 1. SƠ ĐỒ CHI TIẾT NHÓM 1 — ĐỊA LÝ, THỊ TRƯỜNG, CHI NHÁNH & KÊNH BÁN

Phân tách rạch ròi 4 khái niệm: **Địa giới hành chính 2 cấp (`provinces` → `wards`)**, **Thị trường kinh doanh (`markets`)**, **Chi nhánh (`branches`)** kèm giờ mở/đóng cửa & ngày khai trương, **Kênh bán (`sales_channels`, `market_channels`)**, và **Phạm vi giao hàng (`branch_delivery_zones`)**.

```mermaid
erDiagram
    ADMINISTRATIVE_REGIONS {
        integer id PK
        varchar name
        varchar name_en
        varchar code_name
        varchar code_name_en
    }
    ADMINISTRATIVE_UNITS {
        integer id PK
        varchar full_name
        varchar full_name_en
        varchar short_name
        varchar short_name_en
        varchar code_name
        varchar code_name_en
    }
    PROVINCES {
        varchar code PK
        varchar name
        varchar name_en
        varchar full_name
        varchar full_name_en
        varchar code_name
        integer administrative_unit_id FK
    }
    WARDS {
        varchar code PK
        varchar name
        varchar name_en
        varchar full_name
        varchar full_name_en
        varchar code_name
        varchar province_code FK
        integer administrative_unit_id FK
    }
    MARKETS {
        bigint id PK
        varchar code UK
        varchar name
        integer region_id FK
        varchar primary_province_code FK
        boolean is_active
        date launched_at
    }
    BRANCHES {
        bigint id PK
        varchar code UK
        varchar name
        bigint market_id FK
        varchar province_code FK
        varchar ward_code FK
        varchar street_address
        varchar ward_name_snapshot
        varchar province_name_snapshot
        varchar phone
        time open_time
        time close_time
        date opened_at
        date closed_at
        varchar status
    }
    SALES_CHANNELS {
        bigint id PK
        varchar code UK
        varchar name
        varchar channel_group
        boolean is_active
    }
    MARKET_CHANNELS {
        bigint id PK
        bigint market_id FK
        bigint channel_id FK
        date launched_at
        boolean is_active
    }
    BRANCH_DELIVERY_ZONES {
        bigint id PK
        bigint branch_id FK
        varchar ward_code FK
        integer delivery_priority
        numeric standard_shipping_fee
        integer estimated_minutes
        boolean is_active
    }

    ADMINISTRATIVE_UNITS ||--o{ PROVINCES : "loai_cap_tinh"
    ADMINISTRATIVE_UNITS ||--o{ WARDS : "loai_cap_phuong_xa"
    PROVINCES ||--o{ WARDS : "gom_phuong_xa"
    ADMINISTRATIVE_REGIONS ||--o{ MARKETS : "thuoc_vung_dia_ly"
    PROVINCES ||--o{ MARKETS : "tinh_trung_tam"
    MARKETS ||--o{ BRANCHES : "van_hanh"
    PROVINCES ||--o{ BRANCHES : "tinh_tp_cn"
    WARDS ||--o{ BRANCHES : "phuong_xa_cn"
    MARKETS ||--o{ MARKET_CHANNELS : "mo_kenh"
    SALES_CHANNELS ||--o{ MARKET_CHANNELS : "kich_hoat"
    BRANCHES ||--o{ BRANCH_DELIVERY_ZONES : "phu_giao_hang"
    WARDS ||--o{ BRANCH_DELIVERY_ZONES : "pham_vi_phuong"
```

---

## 2. SƠ ĐỒ CHI TIẾT NHÓM 2 — DANH MỤC, SẢN PHẨM, SKU & ĐỊNH GIÁ ĐA CHIỀU

Hợp nhất `product_sizes` + `product_variants` + món tiêu chuẩn thành `PRODUCT_SKUS` (kèm `UNIQUE NULLS NOT DISTINCT` chống trùng thuộc tính); tách hoàn toàn định giá ra `PRICE_BOOKS` (ràng buộc `FOREIGN KEY (branch_id, market_id)` + `EXCLUDE USING gist` chống chồng lấn) / `PRICE_BOOK_ITEMS` và bật/tắt món ra `BRANCH_CATALOG_AVAILABILITY` dùng **3 cột FK thực biệt lập (`product_sku_id`, `topping_id`, `combo_id`) kèm `CHECK` loại trừ lẫn nhau**.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 4, 6
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    SALES_CHANNELS { bigint id PK }
    COMBOS { bigint id PK }
    EMPLOYEES { bigint id PK }

    CATEGORIES {
        varchar id PK
        varchar slug UK
        varchar name
        varchar default_unit
        varchar icon
        integer display_order
        boolean is_active
    }
    PRODUCTS {
        bigint id PK
        varchar product_code UK
        varchar category_id FK
        varchar slug UK
        varchar name
        varchar base_unit
        varchar sub_category
        varchar collection_name
        boolean is_drink
        boolean is_accessory
        boolean is_packaged
        boolean is_cake
        boolean is_hot
        boolean has_topping
        varchar specification
        varchar status
    }
    PRODUCT_SKUS {
        bigint id PK
        bigint product_id FK
        varchar sku_code UK
        varchar legacy_variant_id
        varchar sku_type
        varchar display_label
        varchar size_code
        varchar capacity
        varchar color
        boolean is_default
        boolean is_active
    }
    TOPPINGS {
        varchar id PK
        varchar name
        varchar image
        boolean is_active
    }
    PRODUCT_ALLOWED_TOPPINGS {
        bigint product_id PK,FK
        varchar topping_id PK,FK
    }
    PRICE_BOOKS {
        bigint id PK
        varchar code UK
        varchar name
        varchar scope_type
        bigint market_id FK
        bigint branch_id FK
        bigint channel_id FK
        integer priority
        timestamptz effective_from
        timestamptz effective_to
        boolean is_active
        boolean is_tax_inclusive
        numeric default_tax_rate
        bigint created_by FK
    }
    PRICE_BOOK_ITEMS {
        bigint id PK
        bigint price_book_id FK
        varchar item_type
        bigint product_sku_id FK
        varchar topping_id FK
        bigint combo_id FK
        numeric selling_price
    }
    BRANCH_CATALOG_AVAILABILITY {
        bigint id PK
        bigint branch_id FK
        bigint channel_id FK
        varchar target_type
        bigint product_sku_id FK
        varchar topping_id FK
        bigint combo_id FK
        boolean is_available
        varchar reason
    }

    CATEGORIES ||--o{ PRODUCTS : "chua_sp"
    PRODUCTS ||--o{ PRODUCT_SKUS : "chi_tiet_sku"
    PRODUCTS ||--o{ PRODUCT_ALLOWED_TOPPINGS : "duoc_chon"
    TOPPINGS ||--o{ PRODUCT_ALLOWED_TOPPINGS : "ap_dung_cho"
    MARKETS ||--o{ PRICE_BOOKS : "bang_gia_vung"
    BRANCHES ||--o{ PRICE_BOOKS : "bang_gia_cn"
    SALES_CHANNELS ||--o{ PRICE_BOOKS : "bang_gia_kenh"
    EMPLOYEES ||--o{ PRICE_BOOKS : "nguoi_tao"
    PRICE_BOOKS ||--o{ PRICE_BOOK_ITEMS : "chi_tiet_gia"
    PRODUCT_SKUS ||--o{ PRICE_BOOK_ITEMS : "gia_sku"
    TOPPINGS ||--o{ PRICE_BOOK_ITEMS : "gia_topping"
    COMBOS ||--o{ PRICE_BOOK_ITEMS : "gia_combo"
    BRANCHES ||--o{ BRANCH_CATALOG_AVAILABILITY : "cau_hinh_tai_cn"
    SALES_CHANNELS ||--o{ BRANCH_CATALOG_AVAILABILITY : "theo_kenh"
    PRODUCT_SKUS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_sku"
    TOPPINGS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_topping"
    COMBOS ||--o{ BRANCH_CATALOG_AVAILABILITY : "trang_thai_combo"
```

---

## 3. SƠ ĐỒ CHI TIẾT NHÓM 3 — KHO CHI NHÁNH, NGUYÊN LIỆU, LÔ HÀNG & CÔNG THỨC BOM

Mỗi chi nhánh sở hữu kho riêng (`BRANCH_INVENTORY`, `INVENTORY_BATCHES` theo **FEFO**), tính giá xuất kho theo **bình quân gia quyền di động** (kèm `cost_source`), chống xuất kho lặp bằng `idempotency_key`, hỗ trợ giữ hàng (`INVENTORY_RESERVATIONS`), nhập hàng (`PURCHASE_ORDERS`), điều chuyển giữa chi nhánh (`STOCK_TRANSFERS`) và lưu sổ cái (`INVENTORY_TRANSACTIONS`).

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 2, 5, 6, 7
    BRANCHES { bigint id PK }
    PRODUCT_SKUS { bigint id PK }
    TOPPINGS { varchar id PK }
    ORDERS { bigint id PK }
    ORDER_ITEMS { bigint id PK }
    EMPLOYEES { bigint id PK }
    SIMULATION_RUNS { bigint id PK }

    SUPPLIERS {
        bigint id PK
        varchar code UK
        varchar name
        varchar contact_name
        varchar phone
        boolean is_active
    }
    INVENTORY_ITEMS {
        bigint id PK
        varchar item_code UK
        varchar name
        varchar item_type
        varchar base_unit
        varchar purchase_unit
        bigint default_supplier_id FK
        boolean track_expiry
        numeric default_min_stock
        boolean is_active
    }
    ITEM_UNIT_CONVERSIONS {
        bigint id PK
        bigint inventory_item_id FK
        varchar from_unit
        numeric to_base_factor
        boolean is_default_purchase
    }
    RECIPES {
        bigint id PK
        varchar target_type
        bigint product_sku_id FK
        varchar topping_id FK
        integer version
        timestamptz effective_from
        boolean is_active
        bigint created_by FK
    }
    RECIPE_ITEMS {
        bigint id PK
        bigint recipe_id FK
        bigint inventory_item_id FK
        numeric qty_per_portion
        numeric waste_factor
        varchar option_condition
    }
    BRANCH_INVENTORY {
        bigint branch_id PK,FK
        bigint inventory_item_id PK,FK
        numeric on_hand_qty
        numeric reserved_qty
        numeric available_qty
        numeric moving_avg_cost
        numeric min_stock_threshold
    }
    INVENTORY_BATCHES {
        bigint id PK
        bigint branch_id FK
        bigint inventory_item_id FK
        varchar batch_code
        bigint po_item_id FK
        bigint transfer_item_id FK
        timestamptz received_at
        date expired_at
        numeric initial_qty
        numeric remaining_qty
        numeric import_unit_cost
        varchar status
    }
    PURCHASE_ORDERS {
        bigint id PK
        varchar po_code UK
        bigint branch_id FK
        bigint supplier_id FK
        varchar status
        numeric total_amount
        timestamptz received_at
        bigint created_by FK
        bigint approved_by FK
        boolean is_simulated
        bigint simulation_run_id FK
    }
    PURCHASE_ORDER_ITEMS {
        bigint id PK
        bigint po_id FK
        bigint inventory_item_id FK
        varchar purchase_unit
        numeric conversion_factor
        numeric qty_received
        numeric base_qty_received
        numeric unit_cost_base
        varchar batch_code
        date expired_at
    }
    STOCK_TRANSFERS {
        bigint id PK
        varchar transfer_code UK
        bigint from_branch_id FK
        bigint to_branch_id FK
        varchar status
        bigint requested_by FK
        bigint approved_by FK
        timestamptz shipped_at
        timestamptz received_at
        boolean is_simulated
        bigint simulation_run_id FK
    }
    STOCK_TRANSFER_ITEMS {
        bigint id PK
        bigint transfer_id FK
        bigint inventory_item_id FK
        bigint source_batch_id FK
        numeric qty_transferred
        numeric transfer_unit_cost
    }
    INVENTORY_RESERVATIONS {
        bigint id PK
        bigint branch_id FK
        bigint order_id FK
        bigint order_item_id FK
        bigint inventory_item_id FK
        numeric reserved_qty
        varchar status
    }
    INVENTORY_TRANSACTIONS {
        bigint id PK
        bigint branch_id FK
        bigint inventory_item_id FK
        bigint batch_id FK
        varchar txn_type
        numeric qty_change
        numeric unit_cost
        varchar cost_source
        numeric total_cost
        numeric before_on_hand
        numeric after_on_hand
        varchar ref_type
        bigint ref_id
        varchar idempotency_key UK
        bigint created_by FK
        boolean is_simulated
        bigint simulation_run_id FK
    }

    SUPPLIERS ||--o{ INVENTORY_ITEMS : "ncc_mac_dinh"
    INVENTORY_ITEMS ||--o{ ITEM_UNIT_CONVERSIONS : "quy_doi_dvt"
    PRODUCT_SKUS ||--o{ RECIPES : "cong_thuc_sku"
    TOPPINGS ||--o{ RECIPES : "cong_thuc_topping"
    EMPLOYEES ||--o{ RECIPES : "lap_cong_thuc"
    RECIPES ||--o{ RECIPE_ITEMS : "thanh_phan_bom"
    INVENTORY_ITEMS ||--o{ RECIPE_ITEMS : "tieu_hao_vat_tu"
    BRANCHES ||--o{ BRANCH_INVENTORY : "ton_tai_cn"
    INVENTORY_ITEMS ||--o{ BRANCH_INVENTORY : "so_du_item"
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "cung_cap"
    BRANCHES ||--o{ PURCHASE_ORDERS : "nhap_kho"
    EMPLOYEES ||--o{ PURCHASE_ORDERS : "lap_duyet_po"
    SIMULATION_RUNS ||--o{ PURCHASE_ORDERS : "sinh_po"
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : "chi_tiet_po"
    INVENTORY_ITEMS ||--o{ PURCHASE_ORDER_ITEMS : "vat_tu_po"
    BRANCHES ||--o{ INVENTORY_BATCHES : "luu_lo_cn"
    INVENTORY_ITEMS ||--o{ INVENTORY_BATCHES : "lo_vat_tu"
    PURCHASE_ORDER_ITEMS ||--o{ INVENTORY_BATCHES : "nhap_lo"
    BRANCHES ||--o{ STOCK_TRANSFERS : "xuat_hoac_nhan"
    EMPLOYEES ||--o{ STOCK_TRANSFERS : "duyet_chuyen"
    SIMULATION_RUNS ||--o{ STOCK_TRANSFERS : "sinh_chuyen_kho"
    STOCK_TRANSFERS ||--o{ STOCK_TRANSFER_ITEMS : "chi_tiet_chuyen"
    INVENTORY_ITEMS ||--o{ STOCK_TRANSFER_ITEMS : "vat_tu_chuyen"
    INVENTORY_BATCHES ||--o{ STOCK_TRANSFER_ITEMS : "lay_tu_lo"
    STOCK_TRANSFER_ITEMS ||--o{ INVENTORY_BATCHES : "sinh_lo_dich"
    BRANCHES ||--o{ INVENTORY_RESERVATIONS : "giu_tai_cn"
    ORDERS ||--o{ INVENTORY_RESERVATIONS : "giu_cho_don"
    ORDER_ITEMS ||--o{ INVENTORY_RESERVATIONS : "giu_cho_mon"
    INVENTORY_ITEMS ||--o{ INVENTORY_RESERVATIONS : "vat_tu_giu"
    BRANCHES ||--o{ INVENTORY_TRANSACTIONS : "so_cai_cn"
    INVENTORY_ITEMS ||--o{ INVENTORY_TRANSACTIONS : "so_cai_vat_tu"
    INVENTORY_BATCHES ||--o{ INVENTORY_TRANSACTIONS : "xuat_nhap_lo"
    EMPLOYEES ||--o{ INVENTORY_TRANSACTIONS : "nguoi_thuc_hien"
    SIMULATION_RUNS ||--o{ INVENTORY_TRANSACTIONS : "sinh_so_kho"
```

---

## 4. SƠ ĐỒ CHI TIẾT NHÓM 4 — KHÁCH HÀNG, LOYALTY, VOUCHER, FLASH SALE & COMBO

Không triển khai hạng thành viên; hỗ trợ khách có nhiều địa chỉ giao hàng chuẩn hóa, tích/đổi điểm qua `POINT_TRANSACTIONS` + `LOYALTY_REWARD_ITEMS`, tách riêng **`VOUCHER_USAGES`** kiểm soát vòng đời giữ/xác nhận/hoàn lượt Voucher dưới concurrency, giới hạn phạm vi Voucher đa chiều và cấu hình Flash Sale / Combo gắn SKU.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 2, 5, 7
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    SALES_CHANNELS { bigint id PK }
    PROVINCES { varchar code PK }
    WARDS { varchar code PK }
    CATEGORIES { varchar id PK }
    PRODUCTS { bigint id PK }
    PRODUCT_SKUS { bigint id PK }
    ORDERS { bigint id PK }
    SIMULATION_RUNS { bigint id PK }

    CUSTOMERS {
        bigint id PK
        varchar customer_code UK
        varchar full_name
        varchar phone UK
        varchar email UK
        bigint primary_market_id FK
        integer current_points
        varchar status
        boolean is_simulated
        bigint simulation_run_id FK
    }
    CUSTOMER_ADDRESSES {
        bigint id PK
        bigint customer_id FK
        varchar label
        varchar recipient_name
        varchar recipient_phone
        varchar province_code FK
        varchar ward_code FK
        varchar street_address
        varchar ward_name_snapshot
        varchar province_name_snapshot
        boolean is_default
    }
    LOYALTY_REWARD_ITEMS {
        bigint id PK
        varchar code UK
        varchar name
        varchar reward_type
        bigint product_sku_id FK
        varchar voucher_code FK
        integer points_required
        numeric reference_value
        boolean is_active
    }
    POINT_TRANSACTIONS {
        bigint id PK
        bigint customer_id FK
        varchar txn_type
        integer points_delta
        integer balance_after
        bigint order_id FK
        bigint reward_item_id FK
        boolean is_simulated
        bigint simulation_run_id FK
    }
    VOUCHERS {
        varchar code PK
        varchar name
        varchar discount_type
        numeric discount_value
        numeric min_order_value
        numeric max_discount
        integer usage_limit
        integer used_count
        integer per_customer_limit
        boolean is_new_customer_only
        varchar scope_mode
        boolean is_active
        timestamptz start_date
        timestamptz end_date
    }
    VOUCHER_SCOPES {
        bigint id PK
        varchar voucher_code FK
        varchar scope_dimension
        bigint market_id FK
        bigint branch_id FK
        bigint channel_id FK
        varchar category_id FK
        bigint product_id FK
        bigint product_sku_id FK
    }
    VOUCHER_USAGES {
        bigint id PK
        varchar voucher_code FK
        bigint order_id FK
        bigint customer_id FK
        varchar customer_phone_snapshot
        varchar status
        numeric reserved_discount_amount
        timestamptz reserved_at
        timestamptz confirmed_at
        timestamptz released_at
        varchar release_reason
    }
    FLASH_SALES {
        bigint id PK
        varchar code UK
        varchar title
        bigint market_id FK
        bigint branch_id FK
        bigint channel_id FK
        timestamptz start_time
        timestamptz end_time
        boolean is_active
    }
    FLASH_SALE_ITEMS {
        bigint id PK
        bigint flash_sale_id FK
        bigint product_sku_id FK
        numeric sale_price
        integer stock_quota
        integer used_quota
        integer max_qty_per_order
        integer max_qty_per_customer
    }
    COMBO_GROUPS {
        bigint id PK
        varchar code UK
        varchar name_vi
        varchar name_en
        integer display_order
        boolean is_active
    }
    COMBOS {
        bigint id PK
        varchar code UK
        varchar name_vi
        numeric default_combo_price
        numeric reference_retail_price
        boolean is_active
        boolean is_featured
    }
    COMBO_GROUP_MAPPING {
        bigint combo_id PK,FK
        bigint group_id PK,FK
    }
    COMBO_ITEMS {
        bigint id PK
        bigint combo_id FK
        bigint product_sku_id FK
        integer quantity
        varchar default_sugar
        varchar default_ice
        boolean allowed_sugar
        boolean allowed_ice
        boolean allowed_toppings
    }

    MARKETS ||--o{ CUSTOMERS : "thi_truong_kh"
    SIMULATION_RUNS ||--o{ CUSTOMERS : "sinh_khach"
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : "luu_dia_chi"
    PROVINCES ||--o{ CUSTOMER_ADDRESSES : "tinh_tp"
    WARDS ||--o{ CUSTOMER_ADDRESSES : "phuong_xa"
    PRODUCT_SKUS ||--o{ LOYALTY_REWARD_ITEMS : "qua_la_sp"
    VOUCHERS ||--o{ LOYALTY_REWARD_ITEMS : "qua_la_voucher"
    CUSTOMERS ||--o{ POINT_TRANSACTIONS : "lich_su_diem"
    ORDERS ||--o{ POINT_TRANSACTIONS : "phat_sinh_tu_don"
    LOYALTY_REWARD_ITEMS ||--o{ POINT_TRANSACTIONS : "doi_vat_pham"
    SIMULATION_RUNS ||--o{ POINT_TRANSACTIONS : "sinh_diem"
    VOUCHERS ||--o{ VOUCHER_SCOPES : "cau_hinh_pham_vi"
    MARKETS ||--o{ VOUCHER_SCOPES : "gioi_han_vung"
    BRANCHES ||--o{ VOUCHER_SCOPES : "gioi_han_cn"
    SALES_CHANNELS ||--o{ VOUCHER_SCOPES : "gioi_han_kenh"
    CATEGORIES ||--o{ VOUCHER_SCOPES : "gioi_han_dm"
    PRODUCTS ||--o{ VOUCHER_SCOPES : "gioi_han_sp"
    PRODUCT_SKUS ||--o{ VOUCHER_SCOPES : "gioi_han_sku"
    VOUCHERS ||--o{ VOUCHER_USAGES : "luot_dung"
    ORDERS ||--o{ VOUCHER_USAGES : "giu_voucher"
    CUSTOMERS ||--o{ VOUCHER_USAGES : "khach_giu_ma"
    MARKETS ||--o{ FLASH_SALES : "sale_vung"
    BRANCHES ||--o{ FLASH_SALES : "sale_cn"
    SALES_CHANNELS ||--o{ FLASH_SALES : "sale_kenh"
    FLASH_SALES ||--o{ FLASH_SALE_ITEMS : "gom_sku_sale"
    PRODUCT_SKUS ||--o{ FLASH_SALE_ITEMS : "duoc_giam_gia"
    COMBOS ||--o{ COMBO_GROUP_MAPPING : "gan_nhom"
    COMBO_GROUPS ||--o{ COMBO_GROUP_MAPPING : "chua_combo"
    COMBOS ||--o{ COMBO_ITEMS : "gom_thanh_phan"
    PRODUCT_SKUS ||--o{ COMBO_ITEMS : "mon_sku"
```

---

## 5. SƠ ĐỒ CHI TIẾT NHÓM 5 — ĐƠN HÀNG ĐA KÊNH, GIẢM GIÁ, THANH TOÁN & TRẠNG THÁI

Phân biệt kênh bán (`sales_channels`) với hình thức nhận hàng (`fulfillment_type`); tách trạng thái đơn (`order_status`), thanh toán (`payment_status`) và xuất kho (`inventory_status` + `prepared_at`); lưu snapshot tên, SKU, bảng giá áp dụng (`applied_price_book_id`), giá niêm yết gốc (`catalog_unit_price`), giá bán (`unit_price`), phân bổ giảm giá (`allocated_order_discount`), giá vốn + nguồn xác định (`unit_cost_snapshot`, `cost_source`) và phân tách `returned_amount` khỏi `refunded_amount`.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 2, 4, 6, 7
    BRANCHES { bigint id PK }
    MARKETS { bigint id PK }
    SALES_CHANNELS { bigint id PK }
    CUSTOMERS { bigint id PK }
    EMPLOYEES { bigint id PK }
    WORK_SHIFTS { bigint id PK }
    PROVINCES { varchar code PK }
    WARDS { varchar code PK }
    PRODUCTS { bigint id PK }
    PRODUCT_SKUS { bigint id PK }
    COMBOS { bigint id PK }
    TOPPINGS { varchar id PK }
    PRICE_BOOKS { bigint id PK }
    FLASH_SALE_ITEMS { bigint id PK }
    VOUCHERS { varchar code PK }
    VOUCHER_USAGES { bigint id PK }
    POINT_TRANSACTIONS { bigint id PK }
    SIMULATION_RUNS { bigint id PK }

    ORDERS {
        bigint id PK
        varchar order_code UK
        bigint branch_id FK
        bigint market_id FK
        bigint channel_id FK
        varchar fulfillment_type
        bigint customer_id FK
        bigint cashier_employee_id FK
        bigint work_shift_id FK
        varchar shipping_province_code FK
        varchar shipping_ward_code FK
        varchar shipping_street_address
        varchar order_status
        varchar payment_status
        varchar inventory_status
        numeric subtotal_amount
        numeric shipping_fee
        numeric discount_amount
        numeric tax_rate
        numeric tax_amount
        numeric pre_tax_amount
        numeric total_amount
        numeric paid_amount
        numeric refunded_amount
        numeric returned_amount
        numeric total_cogs_amount
        varchar cancel_reason
        bigint cancelled_by_employee_id FK
        timestamptz prepared_at
        boolean is_simulated
        bigint simulation_run_id FK
        timestamptz created_at
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint parent_order_item_id FK
        varchar line_type
        bigint product_id FK
        bigint product_sku_id FK
        bigint combo_id FK
        bigint applied_price_book_id FK
        bigint flash_sale_item_id FK
        varchar product_name_snapshot
        varchar sku_code_snapshot
        varchar variant_label_snapshot
        integer quantity
        integer returned_quantity
        numeric catalog_unit_price
        numeric unit_price
        numeric unit_cost_snapshot
        varchar cost_source
        numeric allocated_order_discount
        numeric tax_rate
        numeric tax_amount
        numeric total_price
        numeric returned_amount
        numeric total_cogs
    }
    ORDER_ITEM_TOPPINGS {
        bigint id PK
        bigint order_item_id FK
        varchar topping_id FK
        bigint applied_price_book_id FK
        varchar topping_name_snapshot
        integer quantity
        numeric unit_price
        numeric unit_cost_snapshot
        varchar cost_source
        numeric tax_rate
        numeric tax_amount
        numeric total_price
        numeric total_cogs
    }
    ORDER_DISCOUNTS {
        bigint id PK
        bigint order_id FK
        bigint order_item_id FK
        bigint customer_id FK
        varchar discount_source
        varchar applies_to
        varchar voucher_code FK
        bigint voucher_usage_id FK
        bigint point_transaction_id FK
        numeric discount_amount
        varchar status
    }
    ORDER_PAYMENTS {
        bigint id PK
        varchar payment_code UK
        bigint order_id FK
        varchar payment_type
        bigint parent_payment_id FK
        varchar payment_method
        numeric amount
        varchar status
        varchar provider_txn_ref
        bigint verified_by_employee_id FK
        timestamptz paid_at
        boolean is_simulated
        bigint simulation_run_id FK
    }
    ORDER_STATUS_HISTORY {
        bigint id PK
        bigint order_id FK
        varchar from_status
        varchar to_status
        bigint changed_by_employee_id FK
        varchar reason
        timestamptz changed_at
    }

    BRANCHES ||--o{ ORDERS : "thuc_hien"
    MARKETS ||--o{ ORDERS : "thi_truong"
    SALES_CHANNELS ||--o{ ORDERS : "kenh_ban"
    CUSTOMERS ||--o{ ORDERS : "khach_mua"
    EMPLOYEES ||--o{ ORDERS : "thu_ngan_huy"
    WORK_SHIFTS ||--o{ ORDERS : "ca_ban"
    PROVINCES ||--o{ ORDERS : "giao_tinh"
    WARDS ||--o{ ORDERS : "giao_xa"
    SIMULATION_RUNS ||--o{ ORDERS : "sinh_don_hang"
    ORDERS ||--o{ ORDER_ITEMS : "gom_dong_hang"
    ORDER_ITEMS ||--o{ ORDER_ITEMS : "mon_con_combo"
    PRODUCTS ||--o{ ORDER_ITEMS : "ref_sp"
    PRODUCT_SKUS ||--o{ ORDER_ITEMS : "ref_sku"
    COMBOS ||--o{ ORDER_ITEMS : "ref_combo"
    PRICE_BOOKS ||--o{ ORDER_ITEMS : "ap_bang_gia_mon"
    FLASH_SALE_ITEMS ||--o{ ORDER_ITEMS : "ap_flash_sale"
    ORDER_ITEMS ||--o{ ORDER_ITEM_TOPPINGS : "gan_topping"
    TOPPINGS ||--o{ ORDER_ITEM_TOPPINGS : "ref_topping"
    PRICE_BOOKS ||--o{ ORDER_ITEM_TOPPINGS : "ap_bang_gia_tp"
    ORDERS ||--o{ ORDER_DISCOUNTS : "khoan_giam"
    ORDER_ITEMS ||--o{ ORDER_DISCOUNTS : "giam_mon"
    CUSTOMERS ||--o{ ORDER_DISCOUNTS : "khach_ap_ma"
    VOUCHERS ||--o{ ORDER_DISCOUNTS : "ma_voucher"
    VOUCHER_USAGES ||--o| ORDER_DISCOUNTS : "xac_nhan_giam"
    POINT_TRANSACTIONS ||--o{ ORDER_DISCOUNTS : "doi_diem"
    ORDERS ||--o{ ORDER_PAYMENTS : "thu_hoac_hoan"
    ORDER_PAYMENTS ||--o{ ORDER_PAYMENTS : "hoan_tu_giao_dich"
    EMPLOYEES ||--o{ ORDER_PAYMENTS : "xac_nhan_thu"
    SIMULATION_RUNS ||--o{ ORDER_PAYMENTS : "sinh_thanh_toan"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "lich_su_trang_thai"
    EMPLOYEES ||--o{ ORDER_STATUS_HISTORY : "nguoi_cap_nhat"
```

---

## 6. SƠ ĐỒ CHI TIẾT NHÓM 6 — NHÂN SỰ, CA LÀM VIỆC & CHI PHÍ VẬN HÀNH

Quản lý **56 nhân viên** theo chức danh & lịch sử điều động chi nhánh; chấm công ca làm thực tế để tính chi phí giờ công/năng suất phục vụ phân tích kinh doanh; tách bạch **Chi phí trực tiếp cửa hàng (`DIRECT_STORE`)**, **Chi phí vận hành (`OPERATING_OVERHEAD`)** và **Chi phí phân bổ (`SHARED_ALLOCATED`)** mà không trùng vào COGS.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 7
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    SIMULATION_RUNS { bigint id PK }

    EMPLOYEES {
        bigint id PK
        varchar employee_code UK
        varchar full_name
        varchar phone UK
        varchar email UK
        varchar job_title
        varchar employment_type
        numeric standard_hourly_cost
        date hire_date
        date terminated_at
        varchar status
        boolean is_simulated
        bigint simulation_run_id FK
    }
    EMPLOYEE_BRANCH_ASSIGNMENTS {
        bigint id PK
        bigint employee_id FK
        bigint branch_id FK
        varchar assigned_job_title
        date effective_from
        date effective_to
        boolean is_primary
        varchar reason
    }
    WORK_SHIFTS {
        bigint id PK
        bigint branch_id FK
        date shift_date
        varchar shift_code
        timestamptz planned_start_at
        timestamptz planned_end_at
        varchar status
        boolean is_simulated
        bigint simulation_run_id FK
    }
    EMPLOYEE_SHIFT_LOGS {
        bigint id PK
        bigint work_shift_id FK
        bigint employee_id FK
        bigint branch_id FK
        numeric planned_hours
        timestamptz actual_check_in_at
        timestamptz actual_check_out_at
        numeric actual_hours
        numeric hourly_rate_snapshot
        numeric estimated_labor_cost
        varchar attendance_status
        boolean is_simulated
        bigint simulation_run_id FK
    }
    EXPENSE_CATEGORIES {
        bigint id PK
        varchar code UK
        varchar name
        varchar expense_group
        varchar default_cost_nature
        boolean is_cogs_excluded
        boolean is_active
    }
    OPERATING_EXPENSES {
        bigint id PK
        varchar expense_code UK
        bigint category_id FK
        varchar cost_nature
        bigint market_id FK
        bigint branch_id FK
        bigint parent_expense_id FK
        varchar allocation_method
        varchar allocation_basis
        numeric allocation_ratio
        boolean is_allocated
        date expense_month
        date incurred_date
        numeric amount
        varchar approval_status
        bigint created_by FK
        bigint approved_by FK
        boolean is_simulated
        bigint simulation_run_id FK
    }

    EMPLOYEES ||--o{ EMPLOYEE_BRANCH_ASSIGNMENTS : "lich_su_bo_tri"
    BRANCHES ||--o{ EMPLOYEE_BRANCH_ASSIGNMENTS : "chi_nhanh_cong_tac"
    BRANCHES ||--o{ WORK_SHIFTS : "ca_cua_hang"
    WORK_SHIFTS ||--o{ EMPLOYEE_SHIFT_LOGS : "danh_sach_truc"
    EMPLOYEES ||--o{ EMPLOYEE_SHIFT_LOGS : "cham_cong_ca"
    BRANCHES ||--o{ EMPLOYEE_SHIFT_LOGS : "chi_phi_gio_cong_cn"
    EXPENSE_CATEGORIES ||--o{ OPERATING_EXPENSES : "loai_chi_phi"
    MARKETS ||--o{ OPERATING_EXPENSES : "chi_phi_cap_vung"
    BRANCHES ||--o{ OPERATING_EXPENSES : "chi_phi_truc_tiep_cn"
    EMPLOYEES ||--o{ OPERATING_EXPENSES : "lap_va_duyet"
    OPERATING_EXPENSES ||--o{ OPERATING_EXPENSES : "phan_bo_tu"
    SIMULATION_RUNS ||--o{ EMPLOYEES : "sinh_nhan_su"
    SIMULATION_RUNS ||--o{ WORK_SHIFTS : "sinh_ca_lam"
    SIMULATION_RUNS ||--o{ EMPLOYEE_SHIFT_LOGS : "sinh_cham_cong"
    SIMULATION_RUNS ||--o{ OPERATING_EXPENSES : "sinh_chi_phi"
```

---

## 7. SƠ ĐỒ CHI TIẾT NHÓM 7 — MÙA VỤ, SỰ KIỆN, GIẢ LẬP & KIẾN TRÚC VIEW PHÂN TÍCH BI

Quản lý metadata đợt sinh dữ liệu giả lập (`SIMULATION_RUNS`) cùng các bảng ngoại sinh/kế hoạch (`DAILY_MARKET_WEATHER`, `BUSINESS_CALENDAR_EVENTS`, `BUSINESS_TARGETS`); **không tạo bảng Dashboard cố định**, thay bằng **5 Views / Materialized Views** tính trực tiếp từ giao dịch.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 6
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    SALES_CHANNELS { bigint id PK }
    EMPLOYEES { bigint id PK }

    SIMULATION_RUNS {
        bigint id PK
        varchar scenario_code UK
        varchar scenario_name
        varchar generator_version
        bigint random_seed
        jsonb parameters_json
        date data_period_start
        date data_period_end
        varchar source_type
        varchar batch_tag
        varchar status
        bigint created_by FK
    }
    DAILY_MARKET_WEATHER {
        bigint id PK
        bigint market_id FK
        date weather_date
        varchar weather_condition
        numeric temp_min_c
        numeric temp_max_c
        numeric rainfall_mm
        integer humidity_pct
        boolean is_simulated
        bigint simulation_run_id FK
    }
    BUSINESS_CALENDAR_EVENTS {
        bigint id PK
        varchar event_code UK
        varchar event_name
        varchar event_type
        bigint market_id FK
        date start_date
        date end_date
        varchar notes
        boolean is_simulated
        bigint simulation_run_id FK
    }
    BUSINESS_TARGETS {
        bigint id PK
        date target_period
        varchar period_type
        varchar scope_type
        bigint market_id FK
        bigint branch_id FK
        bigint channel_id FK
        numeric target_revenue
        numeric target_gross_profit
        numeric target_net_profit
        integer target_order_count
        boolean is_simulated
        bigint simulation_run_id FK
        bigint created_by FK
    }

    EMPLOYEES ||--o{ SIMULATION_RUNS : "chay_kich_ban"
    SIMULATION_RUNS ||--o{ DAILY_MARKET_WEATHER : "sinh_thoi_tiet"
    SIMULATION_RUNS ||--o{ BUSINESS_CALENDAR_EVENTS : "sinh_su_kien"
    SIMULATION_RUNS ||--o{ BUSINESS_TARGETS : "sinh_muc_tieu"
    MARKETS ||--o{ DAILY_MARKET_WEATHER : "thoi_tiet_thi_truong"
    MARKETS ||--o{ BUSINESS_CALENDAR_EVENTS : "su_kien_thi_truong"
    MARKETS ||--o{ BUSINESS_TARGETS : "chi_tieu_vung"
    BRANCHES ||--o{ BUSINESS_TARGETS : "chi_tieu_cn"
    SALES_CHANNELS ||--o{ BUSINESS_TARGETS : "chi_tieu_kenh"
    EMPLOYEES ||--o{ BUSINESS_TARGETS : "nguoi_giao_kpi"
```

### Luồng tổng hợp lớp Views / Materialized Views BI (Thay cho bảng Dashboard cố định)

```mermaid
flowchart LR
    SIM["simulation_runs (loc is_simulated)"] -.-> V1
    SIM -.-> V2
    SIM -.-> V3
    SIM -.-> V4
    SIM -.-> V5
    ORDERS["orders & order_items & order_item_toppings"] --> V1["v_daily_branch_channel_sales (View)"]
    SHIFTS["work_shifts & employee_shift_logs"] --> V3["v_hourly_branch_workload (View)"]
    ORDERS --> V3
    ORDERS --> V2["mv_monthly_branch_pnl (Materialized View)"]
    INV["inventory_transactions (WASTE_* & SALE_EXPORT)"] --> V2
    INV --> V5["v_inventory_turnover_metrics (View)"]
    BATCHES["branch_inventory & inventory_batches"] --> V5
    OPEX["operating_expenses"] --> V2
    TARGETS["business_targets"] --> V2
    ORDERS --> V4["v_product_unit_economics (View)"]
    WEATHER["daily_market_weather & business_calendar_events"] -.-> V1
    WEATHER -.-> V3
```

---

## 8. SƠ ĐỒ CHI TIẾT NHÓM 8 — TÀI KHOẢN, PHÂN QUYỀN RBAC & NHẬT KÝ KIỂM TOÁN

Tách tài khoản xác thực (`USER_ACCOUNTS`) khỏi chức danh nhân sự (`EMPLOYEES`) và khách hàng (`CUSTOMERS`); kế thừa đủ 4 role hệ thống hiện có + mở rộng role chi nhánh/thị trường; hỗ trợ phạm vi quyền `GLOBAL` / `MARKET` / `BRANCH` và ghi nhật ký `AUDIT_LOGS` theo chuẩn `PLAN_V3_1.md`.

```mermaid
erDiagram
    %% Ref entities from Nhom 1, 4, 6
    MARKETS { bigint id PK }
    BRANCHES { bigint id PK }
    CUSTOMERS { bigint id PK }
    EMPLOYEES { bigint id PK }

    USER_ACCOUNTS {
        bigint id PK
        varchar username UK
        varchar password_hash
        varchar email UK
        varchar account_type
        bigint customer_id FK
        bigint employee_id FK
        varchar status
        timestamptz last_login_at
    }
    ROLES {
        bigint id PK
        varchar code UK
        varchar name
        varchar description
        boolean is_system
    }
    PERMISSIONS {
        bigint id PK
        varchar code UK
        varchar module
        varchar description
    }
    ROLE_PERMISSIONS {
        bigint role_id PK,FK
        bigint permission_id PK,FK
    }
    USER_ROLE_SCOPES {
        bigint id PK
        bigint user_account_id FK
        bigint role_id FK
        varchar scope_type
        bigint market_id FK
        bigint branch_id FK
        boolean is_active
    }
    AUDIT_LOGS {
        bigint id PK
        bigint actor_account_id FK
        varchar actor_role_snapshot
        bigint branch_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        varchar entity_name_snapshot
        varchar result_status
        jsonb before_data
        jsonb after_data
        text reason
        varchar ip_address
        timestamptz created_at
    }

    CUSTOMERS ||--o| USER_ACCOUNTS : "tk_khach_hang"
    EMPLOYEES ||--o| USER_ACCOUNTS : "tk_nhan_vien"
    USER_ACCOUNTS ||--o{ USER_ROLE_SCOPES : "gan_quyen"
    ROLES ||--o{ USER_ROLE_SCOPES : "vai_tro"
    MARKETS ||--o{ USER_ROLE_SCOPES : "gioi_han_thi_truong"
    BRANCHES ||--o{ USER_ROLE_SCOPES : "gioi_han_chi_nhanh"
    ROLES ||--o{ ROLE_PERMISSIONS : "so_huu_quyen"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "thuoc_vai_tro"
    USER_ACCOUNTS ||--o{ AUDIT_LOGS : "thuc_hien"
    BRANCHES ||--o{ AUDIT_LOGS : "phat_sinh_tai_cn"
```
