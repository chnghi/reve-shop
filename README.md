# Rêve Café & Tea — Nền Tảng Thương Mại Điện Tử

> Dự án website thương mại điện tử chuyên nghiệp cho thương hiệu đồ uống & cà phê cao cấp phong cách Pháp **Rêve Café & Tea**. Hệ thống được thiết kế theo kiến trúc chuẩn mực Monorepo, phân tách rõ ràng giữa Frontend hiện tại và sẵn sàng tích hợp Backend Spring Boot 3 + MySQL 8.0 trong giai đoạn tiếp theo.

---

## ☕ Điểm Nổi Bật Của Hệ Thống

- **Thực đơn chính thức 47 sản phẩm & 16 loại topping**: Bao gồm Cà phê (Pha máy & Pha phin nóng/đá), Trà & Trà sữa, Bột Matcha Nhật Bản (Nishio, Uji, Yame), Cà phê đóng gói (Espresso Blend, Original, Culi, 3in1), Bánh ngọt Pháp và Phụ kiện Rêve.
- **Quick View Drink Customizer thông minh**: Tùy chỉnh dung tích / quy cách theo pill-selector, chọn độ ngọt / đá, bộ chọn topping 1 dòng với stepper tăng giảm khẩu phần, hiển thị ghi chú cửa hàng theo ngữ cảnh.
- **Quy trình mua hàng khép kín (End-to-End)**: Giỏ hàng mini drawer trượt mượt mà, trang giỏ hàng chi tiết (`/gio-hang/`), kiểm tra mã giảm giá (`REVE30`, `REVE50K`), trang thanh toán chuẩn (`/thanh-toan/`) với phí vận chuyển cố định 15.000đ, quản lý tài khoản (`/tai-khoan/`) và cổng quản trị Admin (`/admin/`).
- **Clean Friendly URLs**: Đường dẫn thân thiện chuẩn phong cách thương hiệu (`/thuc-don/`, `/gio-hang/`, `/thanh-toan/`, `/tai-khoan/`, `/admin/`).
- **Kiến trúc mã nguồn chuẩn hóa**: Mã nguồn JavaScript được tách lớp thành `data`, `services`, `components`, `pages`, `utils`, loại bỏ hoàn toàn mã trùng lặp.
- **Hệ thống tài liệu & DDL chuẩn Spring Boot**: Đặc tả API Contract v2.0, Database Schema DDL MySQL 8.0 (11 bảng) và kiến trúc backend được chuẩn bị sẵn sàng.

---

## 📁 Cấu Trúc Thư Mục Dự Án

```text
Reve/
├── .gitignore                      # Cấu hình bỏ qua file lớn/nhạy cảm (.xlsx, target, node_modules)
├── README.md                       # Tài liệu hướng dẫn tổng quan dự án
├── server.py                       # Runner khởi chạy nhanh dev server (ủy quyền sang tools/server.py)
│
├── frontend/                       # TOÀN BỘ MÃ NGUỒN FRONTEND
│   ├── assets/                     # Tài nguyên tĩnh
│   │   ├── Reve_logo.png           # Logo thương hiệu
│   │   └── images/                 # Banner hero và ảnh sản phẩm/topping theo phân loại
│   │       ├── products/           # 47 sản phẩm & 16 topping phân theo 5 danh mục
│   │       │   ├── banh-ngot/
│   │       │   ├── bot-matcha/
│   │       │   ├── ca-phe/
│   │       │   ├── ca-phe-dong-goi/
│   │       │   ├── phu-kien/
│   │       │   ├── topping/
│   │       │   └── tra/
│   │       └── milktea_hero.jpg
│   ├── css/                        # Bảng định kiểu CSS
│   │   ├── style.css               # Hệ thống design tokens, layout, card, modal, drawer, form
│   │   └── responsive.css          # Quy chuẩn hiển thị Responsive (Desktop, Tablet, Mobile)
│   ├── js/                         # JavaScript phân lớp module hóa
│   │   ├── data/
│   │   │   └── products.js         # Danh mục 47 sản phẩm, 16 topping, bảng giá và config
│   │   ├── services/
│   │   │   └── storage.js          # Service giao tiếp LocalStorage (Giỏ hàng, Khách hàng, Đơn hàng)
│   │   ├── components/
│   │   │   ├── quickview.js        # Component Popup tùy biến món (Quick View Modal)
│   │   │   └── cart-drawer.js      # Component Giỏ hàng mini trượt (Mini Cart Drawer)
│   │   ├── pages/
│   │   │   ├── cart.js             # Logic nghiệp vụ trang Giỏ hàng (/gio-hang/)
│   │   │   ├── checkout.js         # Logic nghiệp vụ trang Đặt hàng & Thanh toán (/thanh-toan/)
│   │   │   └── auth.js             # Quản lý phiên đăng nhập/đăng ký người dùng
│   │   ├── utils/
│   │   │   ├── formatters.js       # Hàm tiện ích định dạng tiền tệ (VND), escape HTML, debounce
│   │   │   └── toast.js            # Hệ thống thông báo Toast UI nổi
│   │   ├── vendor/
│   │   │   └── lucide.min.js       # Thư viện icon Lucide
│   │   └── main.js                 # Router client-side, catalog filter, search và banner slider
│   ├── pages/                      # Các trang HTML canonical của khách hàng
│   │   ├── index.html              # Trang chủ & Thực đơn chính (SPA Storefront)
│   │   ├── cart.html               # Trang giỏ hàng đầy đủ (/gio-hang/)
│   │   ├── checkout.html           # Trang thanh toán đơn hàng (/thanh-toan/)
│   │   ├── account.html            # Trang quản lý thông tin tài khoản & lịch sử đơn (/tai-khoan/)
│   │   ├── login.html              # Trang đăng nhập (/dang-nhap/)
│   │   └── register.html           # Trang đăng ký (/dang-ky/)
│   └── admin/                      # Cổng quản trị hệ thống
│       ├── index.html              # Dashboard quản trị, bảng thống kê và đơn hàng
│       ├── login.html              # Đăng nhập dành cho Admin
│       ├── admin.css               # CSS giao diện quản trị Admin
│       ├── admin.js                # Logic Dashboard Admin
│       └── admin-api.js            # Lớp service API mô phỏng cho Admin
│
├── backend/                        # THƯ MỤC DÀNH CHO BACKEND SPRING BOOT 3
│   └── README.md                   # Hướng dẫn kiến trúc, cấu hình JPA, Maven/Gradle, MySQL
│
├── docs/                           # TÀI LIỆU KỸ THUẬT & ĐẶC TẢ
│   ├── ARCHITECTURE.md             # Kiến trúc tổng thể Monorepo & luồng dữ liệu
│   ├── API_CONTRACT.md             # Đặc tả RESTful API Contract v2.0 kết nối Spring Boot
│   └── ADMIN_API_SPEC.md           # Đặc tả API quản trị hệ thống
│
├── data/                           # DỮ LIỆU NGUỒN & CƠ SỞ DỮ LIỆU
│   ├── README.md                   # Quy chuẩn đồng bộ dữ liệu Excel -> JSON -> MySQL
│   ├── schema.sql                  # MySQL 8.0 DDL (11 bảng quan hệ chuẩn hóa 3NF)
│   └── products_catalog.json       # JSON Catalog 47 sản phẩm & 16 topping
│
├── tests/                          # KIỂM THỬ TỰ ĐỘNG
│   └── verify_refactored_project.mjs # Bộ kiểm thử tự động E2E Headless Chrome CDP (23 route + full flow)
│
└── tools/                          # CÔNG CỤ PHÁT TRIỂN & DEV SERVER
    └── server.py                   # Dev server Python phục vụ SPA routes & Pretty URLs
```

---

## 🚀 Hướng Dẫn Chạy Dự Án (Quickstart)

### 1. Yêu cầu môi trường
- **Python**: Phiên bản 3.8+ (dùng để chạy dev server phục vụ SPA routes).
- **Node.js**: Phiên bản 18+ (tùy chọn, dùng khi chạy bộ kiểm thử tự động).

### 2. Khởi chạy máy chủ cục bộ (Local Dev Server)

Mở terminal tại thư mục gốc của dự án (`Reve`) và thực thi:

```bash
python server.py 3000
```

Dev Server sẽ lắng nghe tại cổng `3000` và hỗ trợ đầy đủ SPA Routing Fallback cũng như mapping các Pretty URLs:

| Đường dẫn trên trình duyệt | File HTML được phục vụ | Chức năng |
| :--- | :--- | :--- |
| `http://localhost:3000/` | `frontend/pages/index.html` | Trang chủ & Thực đơn chính |
| `http://localhost:3000/thuc-don/` | `frontend/pages/index.html` | Danh mục toàn bộ món (SPA) |
| `http://localhost:3000/gio-hang/` | `frontend/pages/cart.html` | Trang giỏ hàng đầy đủ |
| `http://localhost:3000/thanh-toan/` | `frontend/pages/checkout.html` | Trang đặt hàng & thanh toán |
| `http://localhost:3000/tai-khoan/` | `frontend/pages/account.html` | Thông tin tài khoản & Lịch sử đơn |
| `http://localhost:3000/dang-nhap/` | `frontend/pages/login.html` | Đăng nhập khách hàng |
| `http://localhost:3000/dang-ky/` | `frontend/pages/register.html` | Đăng ký tài khoản mới |
| `http://localhost:3000/admin/` | `frontend/admin/index.html` | Bảng điều khiển quản trị Admin |
| `http://localhost:3000/admin/login/` | `frontend/admin/login.html` | Đăng nhập Admin |

---

## 🧪 Kiểm Thử Tự Động (E2E Verification Suite)

Hệ thống đi kèm bộ kiểm thử tự động toàn diện sử dụng **Headless Chrome qua Chrome DevTools Protocol (CDP)** tại `tests/verify_refactored_project.mjs`:

```bash
node tests/verify_refactored_project.mjs
```

### Các kịch bản kiểm thử tự động được thực thi:
1. **HTTP Status Code Verification**: 23/23 routes và static assets (HTML, CSS, JS, hình ảnh) phản hồi HTTP `200 OK`.
2. **Catalog Integrity**: Khởi tạo và render đầy đủ 47 sản phẩm chính và 16 topping.
3. **Single-Spec Quick View**: Mở sản phẩm 1 quy cách (Espresso Blend 1kg, 539.000đ; Matcha Nishio 100g, 799.000đ), kiểm tra bộ chọn pill, vị trí Ghi chú cửa hàng nằm trên Mô tả sản phẩm.
4. **Multi-Spec Quick View**: Mở sản phẩm nhiều quy cách (Cà phê Rang Xay Original 200g/500g), chuyển đổi biến thể 500g (199.000đ), kiểm tra tính giá tự động.
5. **Cart Drawer**: Mở drawer trượt từ bên phải, cập nhật số lượng và tổng thanh toán.
6. **Full Cart Page (`/gio-hang/`)**: Kiểm tra bảng hiển thị sản phẩm, áp dụng thành công mã voucher `REVE30` (-30.000đ).
7. **Checkout Flow (`/thanh-toan/`)**: Điền form thông tin khách hàng, đặt hàng thành công, sinh mã đơn `REV-YYYYMMDD-XXXX`, ghi nhận vào `reve_orders` trong LocalStorage và làm sạch giỏ hàng.
8. **Account Orders (`/tai-khoan/?tab=orders`)**: Xác minh hiển thị đơn hàng vừa đặt trong lịch sử tài khoản.
9. **Admin Dashboard (`/admin/`)**: Kiểm tra truy cập bảng điều khiển quản trị hệ thống.
10. **Mobile Responsiveness**: Giả lập màn hình điện thoại (390 × 844 px), xác minh thanh tìm kiếm và menu hamburger hoạt động mượt mà.
11. **Console Health**: 0 lỗi JavaScript console trong suốt toàn bộ quá trình duyệt web.

---

## ☕ Kết Nối Backend Spring Boot (Giai Đoạn Kế Tiếp)

1. **Kiến trúc đề xuất**: Spring Boot 3.2+, Java 17/21, Spring Data JPA, Spring Security, MySQL 8.0+.
2. **DDL Cơ sở dữ liệu**: Tham khảo file `data/schema.sql` gồm 11 bảng chuẩn hóa: `categories`, `products`, `product_variants`, `toppings`, `users`, `addresses`, `orders`, `order_items`, `order_item_toppings`, `vouchers`, `inventory_transactions`.
3. **Đặc tả API**:
   - `docs/API_CONTRACT.md`: Toàn bộ đặc tả REST API cho storefront (Catalog, Cart, Orders, Auth).
   - `docs/ADMIN_API_SPEC.md`: Toàn bộ đặc tả REST API cho admin (Dashboard, Quản lý sản phẩm, Quản lý đơn hàng).
4. **Chuyển đổi giao tiếp Frontend sang Backend**:
   Trong `frontend/js/services/storage.js`, các hàm `getCart()`, `saveOrder()` được thiết kế sẵn sàng chuyển đổi từ LocalStorage sang `fetch('/api/v1/...')` mà không làm thay đổi các thành phần giao diện (UI Components).

---

## 🛡️ Bản Quyền & Giấy Phép

Dự án thuộc quyền sở hữu của thương hiệu **Rêve Café & Tea**. Phát triển phục vụ mục đích học tập và thương mại điện tử chuyên nghiệp.
