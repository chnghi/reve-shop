# Backend — Rêve Café & Tea

Backend dùng Java 21, Spring Boot 3.4.5, PostgreSQL (`reve_shop_v2_repair_test`) và Spring Security (JWT, BCrypt). Ngoài REST API (`/api/**`), backend còn phục vụ trực tiếp toàn bộ giao diện `frontend/` trên cổng `8080`.

## Khởi chạy nhanh

```powershell
cd backend
mvn spring-boot:run
```

- Trang khách hàng: `http://localhost:8080/`
- Trang quản trị: `http://localhost:8080/admin/login`

## Tổng hợp các nội dung đã fix & hoàn thiện

1. **Chạy 1 lệnh `mvn spring-boot:run` cho cả Backend & Frontend**
   - Thêm `FrontendWebConfig` (`config/FrontendWebConfig.java`) phục vụ tài nguyên tĩnh (`/assets/**`, `/css/**`, `/js/**`, `/pages/**`, `/admin/**`) từ `frontend/`.
   - Thêm `FrontendController` (`controller/FrontendController.java`) xử lý trang chủ, các route tiếng Việt (`/thuc-don`, `/gio-hang`, `/thanh-toan`, `/dang-nhap`, `/dang-ky`, `/tai-khoan`, ...) và fallback `/admin/{route}` để bỏ dấu `#` trên URL (`/admin/dashboard`, `/admin/orders`, `/admin/costs`, ...).
   - Cập nhật `SecurityConfig` (`security/SecurityConfig.java`) giữ nguyên phân quyền `/api/**` (JWT & vai trò), đồng thời cho phép truy cập công khai các route giao diện web và file tĩnh.

2. **Đăng nhập Admin & Phân quyền RBAC (`frontend/admin/admin-access.js`, `frontend/admin/admin-api.js`)**
   - Sửa `grantsFor()` đọc đúng cả định dạng snake_case (`role_code`, `scope_type`, `market_code`, `branch_code`) và camelCase (`role`, `scopeType`, `scopeMarket`, `scopeBranch`), khắc phục lỗi *"Tài khoản chưa được cấu hình vai trò hoặc phạm vi quản trị phù hợp"*.
   - Cập nhật `loadContext()` ưu tiên gọi `getCurrentAdminProfile()` (`/api/admin/auth/me`) để mọi vai trò (không chỉ `SUPER_ADMIN`) đều đăng nhập được.
   - Sửa `_assertServiceAccess('COSTS', ...)` thành `'FINANCE_BI'` và chuẩn hóa `hasPermission()` không phân biệt hoa/thường để vai trò Kế toán (`ACCOUNTANT` — `my.pham`) tải được đầy đủ dữ liệu trang Chi phí & Lợi nhuận (`/admin/costs`).

3. **Tải dữ liệu các phân hệ Admin & Biểu đồ**
   - Sửa các hàm trong `frontend/admin/admin-api.js` (`getProducts`, `getCombos`, `getToppings`, `getCustomers`, `getPromotions`, `getFlashSales`, `getLoyaltyGifts`, `getBranches`, `getInventory`, `getSuppliers`, `getEmployees`, `getPnlReport`, `getOperatingExpenses`, `getAuditLogsFiltered`) trả về đúng cấu trúc object phân trang + KPI mà `frontend/admin/admin.js` yêu cầu.
   - Sửa `renderCogsTopProductsChart()` và `renderCostsBenchmarkChart()` trong `frontend/admin/admin.js` ánh xạ đúng các lựa chọn của `#cogsChartMetricSelect` (`cogs_ratio_desc`, `profit_desc`, `margin_asc`) và `#benchmarkChartMetric` (`profit`, `cost_structure`).

4. **Nghiệp vụ Đơn hàng & Dữ liệu kiểm thử (`AdminOrderController.java`, `OrderTestSeedRunner.java`, `admin-api.js`)**
   - Hỗ trợ lọc theo thị trường (`marketCode`), chi nhánh (`branchCode`), khoảng ngày (`fromDate`/`toDate`), phương thức & trạng thái thanh toán, và ánh xạ chuẩn enum PostgreSQL (`PENDING_CONFIRM`, `CONFIRMED`, `PREPARING`, `SHIPPING`, `COMPLETED`, `CANCELLED`).
   - Hỗ trợ cập nhật trạng thái đơn (`PATCH /api/admin/orders/{idOrCode}/status`) bằng cả `id` và `orderCode`, nhận diện đơn VietQR chờ xác nhận thanh toán, ghi nhận `order_status_history` và `audit_logs`.
   - Thêm `OrderTestSeedRunner` (`config/OrderTestSeedRunner.java`) tự động tạo 10 đơn hàng mẫu (`TEST-20261204-0001` → `TEST-20261204-0010`) phủ đủ 3 thị trường (`HCM`, `HN`, `DN`), 6 chi nhánh và 6 trạng thái.

5. **Tự động cấp tài khoản sau khi xác nhận thanh toán (không tạo/trả mật khẩu qua API)**
   - `AdminOrderController.provisionCustomerAccountIfGuest()`: khi đơn hàng của khách vãng lai (`customer_id IS NULL`) chuyển sang `PAID` (xác nhận VietQR hoặc hoàn tất COD), hệ thống tự động tạo `customers` + `user_accounts` với hash ngẫu nhiên (`UUID` + BCrypt), **không** sinh mật khẩu mặc định và **không** trả mật khẩu qua API (chỉ trả `accountSetupRequired: true`).
   - Cập nhật `frontend/js/pages/checkout.js`, `frontend/pages/checkout.html` (không tạo tài khoản khi đơn chưa thanh toán, chỉ thông báo sẽ kích hoạt sau khi thanh toán) và `frontend/js/pages/auth.js` (`handleLoginSubmit()` gọi `POST /api/v1/auth/login` trước khi fallback local).

6. **Giao diện, UX & Bảo mật phiên**
   - Thay thế toàn bộ hộp thoại gốc trình duyệt (`confirm`, `alert`, `prompt`) trong Admin bằng modal `#modalAdminDialog` (`uiConfirm`, `uiAlert`, `uiPrompt`) tại `frontend/admin/index.html`, `frontend/admin/admin.js`, `frontend/admin/admin-api.js`.
   - Thêm cơ chế tự động đăng xuất sau 5 phút không thao tác cho cả Admin (`admin.js`, `admin-login.js`) và Khách hàng (`auth.js`).
   - Sửa nhãn `"Tài khoản nhận VietQR (cấu hình hiển thị):"` → `"Tài khoản nhận tiền:"` tại `frontend/admin/index.html` và sửa CSS cho các thẻ `<select>` trong `frontend/admin/admin.css` để không bị cắt nét chữ tiếng Việt.

7. **API Đặt hàng Storefront, Giá bán, Voucher, Flash Sale, Tích điểm & Transaction**
   - `StorefrontOrderController` (`POST /api/v1/orders`) & `OrderInventoryService`: sửa mã trạng thái khởi tạo thành `PENDING_CONFIRM`, `inventory_status = 'RESERVED'`, ánh xạ đúng kênh `ONLINE_WEB` / `IN_STORE`.
   - Lưu đầy đủ `order_items` (`SINGLE`, `COMBO` + `COMBO_COMPONENT`), `order_item_toppings`, `order_discounts`, `voucher_usages`, `point_transactions` (khi đổi điểm), `order_payments`, `order_status_history`.
   - Tính giá theo `price_books` (theo thị trường & kênh) và `flash_sales` / `flash_sale_items` (kiểm tra khung giờ, giới hạn đơn, quota `FOR UPDATE`), giữ tồn kho nguyên liệu theo BOM (`recipes` + `recipe_items`) trong `@Transactional` và tự rollback khi có lỗi hoặc thiếu tồn kho.

8. **Vòng đời đơn hàng & Hoàn tiền (`AdminOrderController.java`, `OrderInventoryService.java`)**
   - Kiểm tra luồng chuyển trạng thái hợp lệ (`PENDING_CONFIRM` → `CONFIRMED` → `PREPARING` → `SHIPPING`/`READY_FOR_PICKUP` → `COMPLETED`, hoặc `CANCELLED`).
   - Tự động trừ kho FEFO (`DEDUCTED`, ghi `inventory_transactions` `SALE_EXPORT`) khi pha chế/hoàn tất; cộng điểm tích lũy (`EARN_ORDER`) khi `COMPLETED`; giải phóng tồn giữ chỗ (`RELEASED`), hoàn lượt voucher và ghi giao dịch hoàn tiền (`REFUND`, `payment_status = 'REFUNDED'`) khi hủy đơn đã thanh toán.

9. **Sửa lỗi Khóa khách hàng, Lọc danh mục & Phân trang chính xác**
   - `StorefrontCatalogController`: sửa `count(*)` thiếu `LEFT JOIN categories` và hỗ trợ lọc `categoryId` theo cả `id` và `slug`.
   - `AdminCustomerPromotionController`: dùng `SELECT count(*)` chính xác thay `estimatedRowCount`, lọc `marketCode` + che thông tin theo quyền `CUSTOMER_CONTACT_READ`; sửa `PATCH /api/admin/customers/{id}/lock` dùng đúng trạng thái `BLOCKED`/`ACTIVE` theo `chk_customers_status` và ghi `audit_logs`.
   - `AdminOrderController` & `AdminInventoryController`: thay `estimatedRowCount` bằng `SELECT count(*)` theo đúng bộ lọc.

10. **Hoàn thiện API Kho, Dashboard/BI/DSS, Tài chính & Hệ thống**
    - `AdminInventoryController`: bổ sung `POST /receive`, `POST /issue`, `POST /audit`, `POST /transfers`, `PATCH /transfers/{id}/complete`, `GET /recipes`.
    - `AdminBiController` & `AdminFinanceController`: bổ sung `byChannel` cho dashboard, `GET /dss/actions`, `GET /finance/benchmark`, `GET /finance/product-margins`, `GET /finance/expense-categories`.
    - `AdminCatalogController`, `AdminOrgController`, `AdminCustomerPromotionController`: bổ sung `GET /categories`, `PATCH /combos/{id}/status`, `PATCH /vouchers/{code}/status`, `PATCH /branches/{id}/status`, `PATCH /employees/{id}/status`.
    - `AdminSystemController`: bổ sung `PUT /roles/{roleCode}/permissions`, `PUT /settings` (ghi `audit_logs` đầy đủ `entity_id`), và bộ lọc `q`/`action` cho `GET /audit-logs`.

## Tài liệu tích hợp

- [Cấu trúc và quy tắc PostgreSQL V2](../docs/DATABASE.md)
- [Sơ đồ ERD V2](../docs/REVE_DB_02B_ERD_V2.md)
- [Hợp đồng REST API](../docs/API_CONTRACT.md)
- [Kiến trúc ứng dụng](../docs/ARCHITECTURE.md)
- [Chức năng Admin và phân quyền](../docs/ADMIN_GUIDE.md)
