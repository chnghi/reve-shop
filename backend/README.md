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

5. **Tự động cấp tài khoản sau khi xác nhận thanh toán**
   - `AdminOrderController.provisionCustomerAccountIfGuest()`: khi đơn hàng của khách vãng lai (`customer_id IS NULL`) chuyển sang `PAID` (xác nhận VietQR hoặc hoàn tất COD), hệ thống tự động tạo `customers` + `user_accounts` (username = SĐT, mật khẩu mặc định BCrypt `reve` + 4 số cuối SĐT) nếu chưa tồn tại và gắn `orders.customer_id`.
   - Cập nhật `frontend/js/pages/checkout.js`, `frontend/pages/checkout.html` (không tạo tài khoản khi đơn chưa thanh toán, chỉ thông báo sẽ kích hoạt sau khi thanh toán) và `frontend/js/pages/auth.js` (`handleLoginSubmit()` gọi `POST /api/v1/auth/login` trước khi fallback local).

6. **Giao diện, UX & Bảo mật phiên**
   - Thay thế toàn bộ hộp thoại gốc trình duyệt (`confirm`, `alert`, `prompt`) trong Admin bằng modal `#modalAdminDialog` (`uiConfirm`, `uiAlert`, `uiPrompt`) tại `frontend/admin/index.html`, `frontend/admin/admin.js`, `frontend/admin/admin-api.js`.
   - Thêm cơ chế tự động đăng xuất sau 5 phút không thao tác cho cả Admin (`admin.js`, `admin-login.js`) và Khách hàng (`auth.js`).
   - Sửa nhãn `"Tài khoản nhận VietQR (cấu hình hiển thị):"` → `"Tài khoản nhận tiền:"` tại `frontend/admin/index.html` và sửa CSS cho các thẻ `<select>` trong `frontend/admin/admin.css` để không bị cắt nét chữ tiếng Việt.

## Tài liệu tích hợp

- [Cấu trúc và quy tắc PostgreSQL V2](../docs/DATABASE.md)
- [Sơ đồ ERD V2](../docs/REVE_DB_02B_ERD_V2.md)
- [Hợp đồng REST API](../docs/API_CONTRACT.md)
- [Kiến trúc ứng dụng](../docs/ARCHITECTURE.md)
- [Chức năng Admin và phân quyền](../docs/ADMIN_GUIDE.md)
