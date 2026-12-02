# Cơ Sở Dữ Liệu PostgreSQL V2 — Rêve Café & Tea

Database và bộ SQL được cung cấp riêng trong `REVE_HANDOVER/database/`; không nằm trong repository GitHub. Dữ liệu JSON của Frontend vẫn được giữ trong repository.

## 1. Thông tin tổng quan

- **Hệ quản trị:** PostgreSQL 17.11 (`UTF-8`, múi giờ `Asia/Ho_Chi_Minh`).
- **Extensions bắt buộc:** `btree_gist` (loại trừ khoảng thời gian Flash Sale không chồng lấn), `pg_trgm` (tìm kiếm gần đúng GIN Trigram).
- **Database nguồn chuẩn hóa:** `reve_shop_v2_repair_test` (bản sao lưu tại `REVE_HANDOVER/database/data/v2/backup/reve_shop_v2_final.backup`, dung lượng `167.019.696` bytes).
  - Lưu ý: `reve_shop_v2` là bản cũ trước khi hiệu chỉnh; khi triển khai mới hoặc kiểm thử tích hợp Backend, sử dụng `reve_shop_v2_repair_test` hoặc khôi phục từ `reve_shop_v2_final.backup`.
- **Sơ đồ quan hệ (ERD):** xem chi tiết tại [REVE_DB_02B_ERD_V2.md](REVE_DB_02B_ERD_V2.md).

---

## 2. Cấu trúc 65 bảng theo 8 nhóm nghiệp vụ

| Nhóm nghiệp vụ | Các bảng chính |
| :--- | :--- |
| **1. Địa giới & Tổ chức** | `administrative_regions`, `administrative_units`, `provinces`, `wards`, `markets`, `branches`, `branch_delivery_zones`, `market_channels` |
| **2. IAM & Phân quyền** | `roles`, `permissions`, `role_permissions`, `user_accounts`, `user_role_scopes` |
| **3. Danh mục & Bảng giá** | `categories`, `products`, `product_skus`, `toppings`, `product_allowed_toppings`, `combo_groups`, `combos`, `combo_group_mapping`, `combo_items`, `price_books`, `price_book_items`, `branch_catalog_availability` |
| **4. Kho & Cung ứng** | `suppliers`, `inventory_items`, `item_unit_conversions`, `recipes`, `recipe_items`, `branch_inventory`, `inventory_batches`, `inventory_transactions`, `purchase_orders`, `purchase_order_items`, `stock_transfers`, `stock_transfer_items`, `inventory_reservations` |
| **5. Đơn hàng & Thanh toán** | `orders`, `order_items`, `order_item_toppings`, `order_payments`, `order_status_history`, `order_discounts` |
| **6. Khách hàng & Marketing** | `customers`, `customer_addresses`, `vouchers`, `voucher_scopes`, `voucher_usages`, `flash_sales`, `flash_sale_items`, `point_transactions`, `loyalty_reward_items` |
| **7. Nhân sự & Chi phí** | `employees`, `employee_branch_assignments`, `work_shifts`, `employee_shift_logs`, `expense_categories`, `operating_expenses`, `business_targets` |
| **8. Thị trường & Hệ thống** | `simulation_runs`, `daily_market_weather`, `business_calendar_events`, `sales_channels`, bảng cấu hình & nhật ký hệ thống |

---

## 3. Quy mô dữ liệu chuẩn hóa (`reve_shop_v2_repair_test`)

| Thực thể / Chỉ số | Giá trị | Ghi chú |
| :--- | ---: | :--- |
| Thị trường / Chi nhánh | `3` / `6` | TP.HCM, Hà Nội, Đà Nẵng |
| Nhân sự (`employees`) | `60` | Bao gồm `NV-027` (`Trần Thảo Vy`) |
| Vai trò / Quyền (`roles` / `permissions`) | `8` / `49` | 8 vai trò chính thức |
| Tài khoản nhân viên (`user_accounts`) | `13` | Trạng thái `DISABLED` chờ Spring Boot cấp mật khẩu BCrypt |
| Khách hàng (`customers`) | `30.000` | Dữ liệu đa thị trường |
| Sản phẩm / SKU / Topping / Combo | `47` / `84` / `16` / `7` | Đã chuẩn hóa theo catalog V2 |
| Nhà cung cấp (`suppliers`) | `4` | Phục vụ đơn nhập kho PO |
| Đơn hàng (`orders`) | `773.229` | Trong đó `750.017` đơn hoàn tất |
| Giao dịch kho (`inventory_transactions`) | `4.079.630` | Theo dõi xuất/nhập/điều chuyển/hao hụt |
| Lô hàng tồn kho (`inventory_batches`) | `804` | `32` lô hết hạn (`19.259.554,82 đ`), `772` lô còn hạn (`465.434.289,57 đ`), tổng vật lý `484.693.844,39 đ` |
| Giao dịch điểm thưởng (`point_transactions`) | `547.899` | Tổng điểm hiện hành `4.555.250` điểm |
| Voucher / Flash Sale / Quà đổi điểm | `6` / `4` / `6` | Bao gồm `CHAOBANMOI` và `CHAOBANMOI_LEGACY` |
| Giá vốn hàng bán (COGS) tháng 11/2026 | `1.049.376.861,20 đ` | Tính theo công thức BOM & xuất kho FEFO |

---

## 4. Quy tắc nghiệp vụ và tính toán dữ liệu

- **Tồn kho 3 lớp:**
  - `Tồn vật lý (Physical)` = `Tồn còn hạn (Usable)` + `Tồn hết hạn (Expired)`.
  - `Tồn khả dụng (Available)` = `Tồn còn hạn (Usable)` − `Tồn giữ chỗ (Reserved)`.
  - Xuất kho nguyên vật liệu áp dụng nguyên tắc **FEFO** (hết hạn sớm xuất trước); lô hết hạn không được đưa vào tồn khả dụng để pha chế/bán hàng.
- **Tài chính & P&L:**
  - Tách bạch doanh thu trước hoàn hủy, doanh thu thuần sau hoàn hủy, thuế VAT thu hộ và giá vốn hàng bán (COGS).
- **Khuyến mãi lịch sử:**
  - `CHAOBANMOI` là voucher hiện hành; `CHAOBANMOI_LEGACY` được tách riêng cho dữ liệu đơn hàng lịch sử để bảo toàn tính toàn vẹn đối soát.
- **Bảo mật tài khoản IAM:**
  - `13` tài khoản nhân viên quản trị được đồng bộ qua `10_iam_roles_accounts_sync.sql` ở trạng thái `DISABLED`, không lưu mật khẩu plaintext. Spring Boot cần băm mật khẩu bằng BCrypt/Argon2 và kích hoạt tài khoản khi triển khai.

---

## 5. Thứ tự thực thi script SQL (gói riêng: `database/data/v2/`)

Khi khởi tạo database mới từ script thay vì dùng file `.backup`, chạy tuần tự theo đúng thứ tự:

1. `01_extensions.sql` — Cài đặt `btree_gist`, `pg_trgm`
2. `02_schema.sql` — Tạo cấu trúc 65 bảng
3. `03_constraints.sql` — Khóa ngoại, ràng buộc toàn vẹn, loại trừ khoảng thời gian
4. `04_indexes.sql` — Chỉ mục B-tree và GIN Trigram
5. `05_functions_triggers.sql` — Hàm nghiệp vụ và trigger tự động
6. `06_views.sql` — View và Materialized View tổng hợp BI / P&L
7. `07_seed_reference.sql` — Dữ liệu danh mục tham chiếu ban đầu
8. `08_migrate_v1_catalog.sql` — Chuyển đổi catalog sản phẩm từ V1 sang V2
9. `09_validate.sql` — Kiểm tra toàn vẹn dữ liệu sau nạp
10. `10_iam_roles_accounts_sync.sql` — Đồng bộ 8 vai trò, 49 quyền và 13 tài khoản nhân viên
