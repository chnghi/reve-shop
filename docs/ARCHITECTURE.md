# Kiến Trúc Hệ Thống Rêve Café & Tea

## 1. Tổng quan kiến trúc

Hệ thống được tổ chức theo mô hình tách biệt **Frontend**, **Backend API (đề xuất)** và **Cơ sở dữ liệu PostgreSQL V2**:

```mermaid
flowchart LR
    U1["Khách hàng (Storefront)"] --> FE["Frontend HTML/CSS/JS"]
    U2["Nhân viên (16 phân hệ Admin)"] --> FE
    FE -->|"Hiện tại (Mock)"| MOCK["admin-api.js + storage.js\nJSON tĩnh + localStorage/sessionStorage"]
    FE -.->|"Mục tiêu tích hợp"| API["Spring Boot 3 REST API\nSpring Security + JWT + RBAC"]
    API -.->|"JPA / Hibernate"| DB[("PostgreSQL 17.11\n65 bảng V2")]
```

| Lớp | Trạng thái hiện tại | Kiến trúc tích hợp mục tiêu |
| :--- | :--- | :--- |
| **Storefront** (`frontend/pages/`) | Chạy độc lập bằng `js/data/products.js` và `localStorage` (`js/services/storage.js`) | Gọi REST API `/api/v1/...` để đọc danh mục, giỏ hàng, đặt hàng và tài khoản |
| **Admin Portal** (`frontend/admin/`) | 16 phân hệ SPA hash-routing, dùng `admin-api.js`, `admin-access.js` và 8 file `frontend/admin/data/*.json` | Thay thế phần đọc/ghi mock trong `admin-api.js` bằng các endpoint `/api/admin/...` |
| **Backend** (`backend/`) | Chưa có mã nguồn Java; mới có tài liệu định hướng tại `backend/README.md` | Monolithic Java Spring Boot 3, xác thực JWT/BCrypt, phân quyền đa tầng |
| **Database** (gói riêng `REVE_HANDOVER/database/data/v2/`) | Đã hoàn thiện schema & dữ liệu V2 trên `reve_shop_v2_repair_test` (65 bảng) và bản backup `reve_shop_v2_final.backup` | Nguồn dữ liệu chính thức cho Spring Boot |

---

## 2. Kiến trúc Frontend hiện tại

### 2.1. Storefront (6 trang khách hàng)

- **Trang chủ & thực đơn (`index.html`):** hiển thị danh mục, tìm kiếm, lọc sản phẩm, chọn quy cách/size/topping (`quickview.js`), giỏ hàng trượt (`cart-drawer.js`).
- **Giỏ hàng & thanh toán (`cart.html`, `checkout.html`):** áp dụng voucher, tính phí giao hàng, tạo đơn hàng lưu tạm vào `localStorage`.
- **Tài khoản & xác thực (`account.html`, `login.html`, `register.html`):** quản lý phiên đăng nhập demo và lịch sử đơn hàng lưu cục bộ.

### 2.2. Admin Portal (`frontend/admin/`, 16 phân hệ)

- **Điều hướng:** sử dụng hash route (`/admin/#<route>`), kiểm tra quyền truy cập qua `ReveAdminAccess` (`admin-access.js`).
- **Lớp dữ liệu & cache:** `admin-api.js` nạp dữ liệu từ `frontend/admin/data/*.json`:
  - `bi_reports_master.json`, `costs_master.json`, `customers_master.json`, `employees_master.json`
  - `inventory_master.json`, `pricing_master.json`, `promotions_master.json`, `suppliers_master.json`
- **Phiên làm việc & làm mới cache:** phiên đăng nhập quản trị lưu trên `sessionStorage`; `admin-api.js` sử dụng khóa `reve_admin_data_version_v2` gắn với `FE_DATA_SYNC_VERSION` để tự động làm mới dữ liệu `localStorage` khi có bản đồng bộ mới.

---

## 3. Kiến trúc Backend & Bảo mật mục tiêu (Spring Boot 3)

Khi triển khai `backend/`, hệ thống cần tuân thủ các nguyên tắc:

1. **Xác thực & mật khẩu:** dùng `BCrypt` hoặc `Argon2` (13 tài khoản quản trị trong bảng `user_accounts` hiện ở trạng thái `DISABLED` và chưa có mật khẩu băm thật cho đến khi Spring Boot cấp/đặt lại).
2. **Kiểm tra quyền đa tầng:** kiểm tra quyền ở Controller (`@PreAuthorize`), Service và lọc dữ liệu theo phạm vi (`GLOBAL`, `MARKET`, `BRANCH`) từ phiên đăng nhập trên server — không tin tham số `role`, `branch_id` hoặc `market_id` do client gửi lên.
3. **Bảo vệ dữ liệu theo trường (Field-level Security):** ẩn các trường nhạy cảm (giá vốn, biên lợi nhuận, OPEX, lương, thông tin liên hệ khách hàng) đối với các vai trò không có quyền xem.
4. **Phân trang & tổng hợp phía server:** các bảng dữ liệu lớn trong PostgreSQL V2 (30.000 khách hàng, 773.229 đơn hàng, 4.079.630 giao dịch kho, 547.899 giao dịch điểm thưởng) bắt buộc phải truy vấn phân trang, lọc và tổng hợp tại Backend/Database.
5. **Audit Log phía server:** mọi thao tác ghi/sửa/hủy phải ghi nhận vào nhật ký hệ thống không cho phép chỉnh sửa hay xóa.

---

## 4. Tổ chức dữ liệu PostgreSQL V2

Cơ sở dữ liệu V2 gồm **65 bảng** chia thành 8 nhóm nghiệp vụ: Địa giới & Tổ chức (8), IAM & Phân quyền (5), Danh mục & Bảng giá (12), Kho & Cung ứng (10), Đơn hàng & Thanh toán (7), Khách hàng & Marketing (9), Nhân sự & Chi phí (7), Thị trường & Hệ thống (7). Chi tiết xem tại [DATABASE.md](DATABASE.md) và [REVE_DB_02B_ERD_V2.md](REVE_DB_02B_ERD_V2.md).
