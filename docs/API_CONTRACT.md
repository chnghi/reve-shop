# Hợp Đồng REST API — Rêve Café & Tea (Đề Xuất Tích Hợp Backend)

> **Lưu ý:** Tài liệu này đặc tả các REST API **đề xuất để triển khai trên Java Spring Boot 3** kết nối PostgreSQL V2. Hiện tại Frontend đang chạy độc lập bằng lớp Mock (`frontend/admin/admin-api.js` và `frontend/js/services/storage.js`).

---

## 1. Quy ước chung & Phân trang

- **Base URL đề xuất:** `/api/v1` (Storefront) và `/api/admin` (Admin Portal).
- **Định dạng dữ liệu:** `application/json; charset=UTF-8`, thời gian chuẩn ISO-8601 (`YYYY-MM-DDTHH:mm:ssZ`).
- **Phân trang bắt buộc phía server:** áp dụng cho các bảng dữ liệu lớn trong PostgreSQL V2 (`30.000` khách hàng, `773.229` đơn hàng, `547.899` giao dịch điểm thưởng, `4.079.630` giao dịch kho).
  - Query chuẩn: `page` (mặc định `0`), `size` (mặc định `20`, tối đa `100`), `sort` (ví dụ `createdAt,desc`), `q` (từ khóa tìm kiếm), `from`, `to`, `market`, `branch`.
- **Cấu trúc Response chuẩn:**
  ```json
  {
    "code": 200,
    "message": "OK",
    "data": {}
  }
  ```
- **Mã lỗi HTTP thống nhất:**
  - `400 Bad Request`: Dữ liệu đầu vào hoặc chuyển trạng thái không hợp lệ.
  - `401 Unauthorized`: Thiếu hoặc hết hạn JWT token.
  - `403 Forbidden`: Không đủ quyền hoặc truy cập ngoài phạm vi thị trường/chi nhánh được cấp.
  - `404 Not Found`: Không tìm thấy tài nguyên.
  - `409 Conflict`: Trùng mã (SKU, voucher, username) hoặc xung đột tồn kho/lịch ca.
  - `423 Locked`: Tài khoản đang bị khóa hoặc ở trạng thái `DISABLED`.

---

## 2. Xác thực & Phân quyền (Spring Security)

- **Cơ chế:** JWT Bearer Token (`Authorization: Bearer <token>`), mật khẩu băm bằng `BCrypt` hoặc `Argon2`.
- **8 vai trò chính thức:** `SUPER_ADMIN`, `OPS_MANAGER`, `STORE_MANAGER`, `SHIFT_LEADER`, `BARISTA`, `CASHIER`, `INVENTORY_STAFF`, `ACCOUNTANT`.
- **Phạm vi dữ liệu (Scope):** `GLOBAL` (toàn chuỗi), `MARKET` (theo thị trường), `BRANCH` (theo chi nhánh). Server tự lấy `user_id`, `role`, `market_id`, `branch_id` từ phiên đăng nhập; mọi tham số phạm vi do client gửi vượt quyền đều bị từ chối `403`.
- **Quy tắc bảo vệ xóa dữ liệu:** 5 phân hệ `ORDERS`, `FINANCE_BI`, `SYSTEM`, `CUSTOMERS`, `INVENTORY` không cho phép xóa cứng ngay cả với `SUPER_ADMIN`.
- **Field-level Security:** ẩn trường nhạy cảm (giá vốn, biên lợi nhuận, OPEX, lương, SĐT/email khách hàng) với các vai trò không có quyền xem.

---

## 3. API Storefront (Khách hàng — `/api/v1`)

| Nhóm | Method | Endpoint | Mô tả |
| :--- | :--- | :--- | :--- |
| **Danh mục & Sản phẩm** | `GET` | `/api/v1/categories` | Danh sách ngành hàng |
| | `GET` | `/api/v1/products` | Danh sách sản phẩm (lọc theo `categoryId`, `search`, `page`, `size`) |
| | `GET` | `/api/v1/products/{id}` | Chi tiết sản phẩm, SKU, size, topping được phép |
| | `GET` | `/api/v1/toppings` | Danh sách 16 topping kèm giá phụ thu |
| **Combo** | `GET` | `/api/v1/combos` | Danh sách combo (`group`, `featured`) |
| | `GET` | `/api/v1/combos/groups` | Danh sách nhóm nhu cầu combo |
| | `GET` | `/api/v1/combos/{idOrCode}` | Chi tiết combo và sản phẩm thành phần |
| **Đơn hàng** | `POST` | `/api/v1/orders` | Tạo đơn hàng mới, áp dụng voucher và tính tổng thanh toán tại server |
| **Tài khoản khách** | `POST` | `/api/v1/auth/register` | Đăng ký tài khoản khách hàng |
| | `POST` | `/api/v1/auth/login` | Đăng nhập khách hàng, trả JWT |
| | `GET` | `/api/v1/account/profile` | Thông tin cá nhân và điểm tích lũy |
| | `GET` | `/api/v1/account/orders` | Lịch sử đơn hàng của khách hàng đang đăng nhập |

---

## 4. API Admin Portal (Quản trị — `/api/admin`)

| Phân hệ | Method | Endpoint đề xuất | Tham số / Payload chính | Quyền yêu cầu | Phạm vi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/admin/auth/login` | `{ username, password }` | Public | — |
| | `POST` | `/api/admin/auth/logout` | — | Authenticated | Theo user |
| | `GET` | `/api/admin/auth/me` | Trả profile, role, scope | Authenticated | Theo user |
| **Dashboard** | `GET` | `/api/admin/bi/dashboard` | `period`, `from`, `to`, `market`, `branch`, `channel`, `granularity` | `DASHBOARD:view` | `GLOBAL`/`MARKET`/`BRANCH` |
| **Reports** | `GET` | `/api/admin/bi/reports/{tab}` | `period`, `market`, `branch`, `channel`, `fulfillment`, `category` | `FINANCE_BI:view` | `GLOBAL`/`MARKET`/`BRANCH` |
| | `GET` | `/api/admin/bi/reports/export` | Bộ lọc báo cáo | `FINANCE_BI:export` | `GLOBAL`/`MARKET`/`BRANCH` |
| **DSS** | `GET` | `/api/admin/dss/findings` | `group`, `priority`, `period`, `branch` | `FINANCE_BI:view` | `GLOBAL`/`MARKET`/`BRANCH` |
| | `POST` | `/api/admin/dss/simulate` | Tham số kịch bản & hòa vốn | `FINANCE_BI:view` | `GLOBAL`/`MARKET`/`BRANCH` |
| **Orders** | `GET` | `/api/admin/orders` | `page`, `size`, `status`, `branchCode`, `from`, `to`, `q` | `ORDERS:view` | `GLOBAL`/`BRANCH` |
| | `PATCH` | `/api/admin/orders/{id}/status` | `{ status, note }` | `ORDERS:edit` | `GLOBAL`/`BRANCH` |
| **Catalog** | `GET/POST/PUT` | `/api/admin/products`, `/combos`, `/toppings` | `category`, `status`, `page`, `size` | `CATALOG:view/create/edit` | `GLOBAL` |
| **Pricing** | `GET/PUT` | `/api/admin/pricing/books`, `/adjust` | `market`, `channel`, `skuCode`, `effectiveFrom` | `PRICING:view/edit` | `GLOBAL` |
| **Customers** | `GET` | `/api/admin/customers` | `segment`, `tier`, `q`, `page`, `size` | `CUSTOMERS:view` | `GLOBAL` |
| | `GET` | `/api/admin/customers/{id}/points` | `page`, `size` | `CUSTOMERS:view` | `GLOBAL` |
| **Promotions** | `GET/POST/PATCH` | `/api/admin/vouchers`, `/flash-sales`, `/loyalty-gifts` | `status`, `market`, `branch` | `PROMOTIONS:view/create/edit` | `GLOBAL`/`BRANCH` |
| **Inventory** | `GET/POST` | `/api/admin/inventory/stock`, `/receipts`, `/transfers`, `/batches` | `branchId`, `status`, `page`, `size` | `INVENTORY:view/create/edit` | `GLOBAL`/`BRANCH` |
| **Suppliers** | `GET/POST/PUT` | `/api/admin/suppliers`, `/{id}/purchase-orders` | `status`, `q`, `page`, `size` | `SUPPLIERS:view/create/edit` | `GLOBAL` |
| **Branches** | `GET/PUT` | `/api/admin/branches`, `/{code}/delivery-policy` | `marketCode` | `BRANCHES:view/edit` | `GLOBAL`/`BRANCH` |
| **Employees** | `GET/POST/PUT` | `/api/admin/employees`, `/shifts`, `/attendance` | `branchId`, `date`, `role` | `EMPLOYEES:view/edit` | `GLOBAL`/`BRANCH` |
| **Costs & P&L** | `GET` | `/api/admin/finance/pnl` | `period`, `branchCode` | `FINANCE_BI:view` | `GLOBAL`/`BRANCH` |
| | `POST` | `/api/admin/finance/expenses` | Khoản chi OPEX mới | `COSTS:create` | `GLOBAL`/`BRANCH` |
| | `PUT/PATCH` | `/api/admin/finance/expenses/{id}` | Cập nhật / duyệt khoản chi | `COSTS:edit` | `GLOBAL`/`BRANCH` |
| **System** | `GET/POST/PATCH` | `/api/admin/users`, `/roles`, `/audit-logs`, `/settings` | `role`, `status`, `module`, `page`, `size` | `SYSTEM:view/create/edit` | `GLOBAL` |

---

## 5. Ánh xạ Frontend Mock sang Backend

| Thành phần Frontend | Chức năng hiện tại (Mock) | Khi tích hợp Spring Boot |
| :--- | :--- | :--- |
| `frontend/js/services/storage.js` | Lưu giỏ hàng, tài khoản khách, đơn tạm vào `localStorage` | Giữ `localStorage` cho giỏ hàng guest; gọi `/api/v1/orders`, `/api/v1/account/*` khi đăng nhập |
| `frontend/admin/admin-api.js` | Đọc `frontend/admin/data/*.json` và lưu thay đổi vào `localStorage` | Thay các hàm đọc/ghi trong `admin-api.js` bằng `fetch` gọi `/api/admin/*` kèm Bearer Token |
| `frontend/admin/admin-access.js` | Kiểm tra quyền UI và ẩn/hiện nút thao tác theo 8 vai trò | Đồng bộ quyền trả về từ `/api/admin/auth/me`; server vẫn là nơi kiểm tra quyền cuối cùng |
