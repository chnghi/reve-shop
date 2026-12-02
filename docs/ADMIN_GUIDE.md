# Hướng Dẫn Hệ Thống Quản Trị & Phân Quyền — Rêve Café & Tea

## 1. Tổng quan 16 trang quản trị (`/admin/`)

Hệ thống quản trị sử dụng hash-routing tại `/admin/#<route>` và kiểm soát truy cập trên giao diện thông qua `ReveAdminAccess` (`frontend/admin/admin-access.js`).

| STT | Route | Module RBAC | Tên phân hệ | Nghiệp vụ chính |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `#dashboard` | `DASHBOARD` | Tổng quan & Điều hành | KPI doanh thu, đơn hàng, biểu đồ xu hướng theo kỳ/thị trường/chi nhánh |
| 2 | `#orders` | `ORDERS` | Đơn hàng & POS | Tiếp nhận, xác nhận thanh toán, đổi trạng thái pha chế/giao hàng, hoàn/hủy đơn |
| 3 | `#products` | `CATALOG` | Sản phẩm & Topping | Quản lý 47 sản phẩm, 84 SKU, danh mục và 16 topping |
| 4 | `#combos` | `CATALOG` | Combo | Quản lý 7 gói combo và nhóm nhu cầu |
| 5 | `#pricing` | `PRICING` | Bảng giá đa thị trường | Quản lý bảng giá theo thị trường × kênh bán và hiệu lực áp dụng |
| 6 | `#customers` | `CUSTOMERS` | Khách hàng & Điểm thưởng | Tra cứu hồ sơ CRM, hạng thành viên, lịch sử điểm thưởng (không sửa hồ sơ cá nhân) |
| 7 | `#promotions` | `PROMOTIONS` | Khuyến mãi & Flash Sale | Quản lý voucher, Flash Sale theo khung giờ và quà đổi điểm |
| 8 | `#inventory` | `INVENTORY` | Quản lý kho & Công thức | Tồn kho 3 lớp (vật lý/khả dụng/hết hạn), xuất/nhập/chuyển kho, kiểm kê, lô FEFO và BOM |
| 9 | `#suppliers` | `SUPPLIERS` | Nhà cung cấp & Nhập hàng | Quản lý 4 nhà cung cấp và đơn đặt hàng nhập kho (PO) |
| 10 | `#branches` | `BRANCHES` | Chi nhánh & Thị trường | Quản lý 6 chi nhánh tại 3 thị trường và chính sách phí giao hàng |
| 11 | `#employees` | `EMPLOYEES` | Nhân viên, Phân ca & Chấm công | Hồ sơ 60 nhân viên, phân ca làm việc và theo dõi chấm công |
| 12 | `#reports` | `FINANCE_BI` | Báo cáo & DSS | Báo cáo đa chiều, xuất dữ liệu và bộ phân tích hỗ trợ quyết định (DSS) |
| 13 | `#costs` | `FINANCE_BI` | Chi phí & Lợi nhuận | Báo cáo P&L, chi phí vận hành (OPEX), giá vốn (COGS), mô phỏng kịch bản và hòa vốn |
| 14 | `#accounts` | `SYSTEM` | Tài khoản & Phân quyền | Quản lý tài khoản nhân viên, vai trò và phạm vi truy cập |
| 15 | `#activity-logs` | `SYSTEM` | Nhật ký hoạt động | Tra cứu lịch sử thao tác hệ thống |
| 16 | `#settings` | `SYSTEM` | Cài đặt hệ thống | Tham số vận hành chuỗi, thuế VAT và cấu hình chung |

---

## 2. 8 vai trò chính thức & Phạm vi dữ liệu

| Mã vai trò | Tên tiếng Việt | Phạm vi mặc định | Trang mặc định |
| :--- | :--- | :---: | :--- |
| `SUPER_ADMIN` | Quản trị viên cấp cao | `GLOBAL` | `#dashboard` |
| `OPS_MANAGER` | Quản lý vận hành | `GLOBAL` | `#dashboard` |
| `STORE_MANAGER` | Quản lý chi nhánh | `BRANCH` | `#dashboard` |
| `SHIFT_LEADER` | Trưởng ca | `BRANCH` | `#orders` |
| `BARISTA` | Nhân viên pha chế | `BRANCH` | `#orders` |
| `CASHIER` | Thu ngân | `BRANCH` | `#orders` |
| `INVENTORY_STAFF` | Quản lý kho | `BRANCH` | `#inventory` |
| `ACCOUNTANT` | Kế toán | `GLOBAL` | `#costs` |

**Quy tắc phạm vi dữ liệu:**
- `GLOBAL`: xem dữ liệu toàn chuỗi (3 thị trường, 6 chi nhánh).
- `MARKET`: chỉ xem và thao tác dữ liệu thuộc thị trường được gán.
- `BRANCH`: chỉ xem và thao tác dữ liệu thuộc chi nhánh được gán.

---

## 3. Ma trận phân quyền theo module

Ký hiệu quyền: `V` = Xem (`view`), `C` = Tạo (`create`), `E` = Sửa (`edit`), `D` = Xóa (`delete`), `X` = Xuất (`export`).

| Module | `SUPER_ADMIN` | `OPS_MANAGER` | `STORE_MANAGER` | `SHIFT_LEADER` | `BARISTA` | `CASHIER` | `INVENTORY_STAFF` | `ACCOUNTANT` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `DASHBOARD` | V, C, E, D, X | V, X | V, X | V | — | — | — | V, X |
| `ORDERS` | V, C, E, X | V, C, E, X | V, C, E, X | V, C, E | V, E | V, C, E | — | V, X |
| `CATALOG` | V, C, E, D, X | V, C, E, X | V | V | V | V | V | V, X |
| `PRICING` | V, C, E, D, X | V, C, E, X | V | V | — | V | — | V, X |
| `CUSTOMERS` | V, C, E, X | V, E, X | V | V | — | V, C | — | — |
| `PROMOTIONS` | V, C, E, D, X | V, C, E, X | V | V | — | V | — | V, X |
| `INVENTORY` | V, C, E, X | V, C, E, X | V, C, E, X | V, C | V | — | V, C, E, X | V, X |
| `SUPPLIERS` | V, C, E, D, X | V, C, E, X | V, C | — | — | — | V, C | V, X |
| `BRANCHES` | V, C, E, D, X | V, E, X | V | V | — | — | — | V, X |
| `EMPLOYEES` | V, C, E, D, X | V, C, E, X | V, E, X | V | — | — | — | — |
| `FINANCE_BI` | V, C, E, X | V, C, E, X | V, C, X | — | — | — | — | V, C, E, X |
| `SYSTEM` | V, C, E, X | V, X | — | — | — | — | — | — |

**Quy tắc bảo vệ dữ liệu đặc biệt:**
- **Không cho phép xóa cứng (`delete = false` với mọi vai trò, kể cả `SUPER_ADMIN`):** áp dụng cho 5 module `ORDERS`, `FINANCE_BI`, `SYSTEM`, `CUSTOMERS`, `INVENTORY`.
- **Không cho phép sửa hồ sơ cá nhân khách hàng (`customers.profile.edit = false`):** mọi vai trò quản trị chỉ được tra cứu (hoặc khóa tài khoản/xử lý điểm theo quyền), không tự ý sửa thông tin cá nhân khách hàng.
- **Thao tác nhạy cảm (`OPERATIONS`):** hủy đơn (`ORDER_CANCEL`), xác nhận thanh toán (`PAYMENT_CONFIRM`), duyệt hoàn tiền (`REFUND_APPROVE`), điều chuyển kho (`INVENTORY_TRANSFER`), kiểm kê (`INVENTORY_AUDIT`) yêu cầu thêm mã quyền chi tiết tương ứng.

---

## 4. Lưu ý vận hành & tích hợp Backend

- **Dữ liệu mẫu trên Frontend hiện tại:** để đảm bảo trình duyệt tải nhanh khi chạy ở chế độ Mock (`frontend/admin/data/*.json`), một số bảng lớn chỉ chứa tập mẫu đại diện (`600` khách hàng, `30` đơn nhập hàng PO, `126` lịch ca làm việc, `112` bản ghi chấm công).
- **Khi kết nối Backend Spring Boot:** toàn bộ truy vấn bảng lớn phải chuyển sang gọi REST API phân trang phía server trên PostgreSQL V2 (`30.000` khách hàng, `773.229` đơn hàng, `4.079.630` giao dịch kho, `547.899` giao dịch điểm thưởng).
- **Bảo mật:** `admin-access.js` chỉ phục vụ hiển thị giao diện; mọi kiểm tra quyền, phạm vi `GLOBAL`/`MARKET`/`BRANCH` và ẩn trường nhạy cảm phải được thực thi lại ở tầng Spring Security & Service.
