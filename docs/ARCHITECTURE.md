# KIẾN TRÚC TỔNG THỂ DỰ ÁN RÊVE CAFÉ & TEA

## 1. Mục Tiêu Thiết Kế
Dự án được cấu trúc theo mô hình **Monorepo Thương Mại Điện Tử Chuyên Nghiệp** tách biệt rõ rệt giữa:
- **Frontend**: Ứng dụng Web HTML5/CSS3/JavaScript thuần, tối ưu SEO, tải trang siêu tốc, responsive desktop và mobile.
- **Backend**: Hệ thống microservices / monolithic API viết bằng Java Spring Boot 3 và cơ sở dữ liệu MySQL 8.
- **Data & Docs**: Toàn bộ tài liệu hợp đồng API, thiết kế kiến trúc và lược đồ cơ sở dữ liệu.

---

## 2. Bản Đồ Thư Mục Dự Án

```
Reve/
├── .gitignore                             # Loại trừ backup, file binary nặng, OS files
├── README.md                              # Tài liệu hướng dẫn chung dự án
├── server.py                              # Entrypoint chạy dev server local
│
├── frontend/                              # Toàn bộ mã nguồn phía giao diện
│   ├── pages/                             # 6 trang HTML chức năng chính thức
│   │   ├── index.html                     # Trang chủ & Thực đơn đầy đủ (SPA)
│   │   ├── cart.html                      # Trang giỏ hàng & áp dụng voucher
│   │   ├── checkout.html                  # Trang thanh toán & giao hàng
│   │   ├── account.html                   # Trang tài khoản & lịch sử đơn hàng
│   │   ├── login.html                     # Trang đăng nhập khách hàng
│   │   └── register.html                  # Trang đăng ký thành viên
│   ├── admin/                             # Module Quản trị hệ thống (/admin/)
│   │   ├── index.html                     # Dashboard thống kê, quản lý đơn, kho, SP
│   │   ├── login.html                     # Đăng nhập quản trị viên
│   │   ├── admin.css                      # Giao diện quản trị đồng bộ Rêve
│   │   ├── admin.js                       # Logic điều khiển giao diện Admin
│   │   └── admin-api.js                   # Mock API / Adapter giao tiếp backend
│   ├── assets/                            # Tài nguyên tĩnh
│   │   ├── Reve_logo.png                  # Logo chính thức
│   │   └── images/
│   │       ├── milktea_hero.jpg           # Banner đồ uống Hero
│   │       └── products/                  # 63 ảnh chuẩn hóa của 47 SP + 16 Topping
│   ├── css/                               # Toàn bộ stylesheets
│   │   ├── style.css                      # Giao diện chính, màu thương hiệu Rêve
│   │   └── responsive.css                 # Tối ưu giao diện tablet & mobile
│   └── js/                                # Mã nguồn JavaScript phân tầng
│       ├── data/
│       │   └── products.js                # Lớp dữ liệu 47 sản phẩm & 16 topping
│       ├── utils/
│       │   ├── formatters.js              # Tiện ích format tiền tệ, escape HTML
│       │   └── toast.js                   # Thông báo Toast
│       ├── services/
│       │   └── storage.js                 # Dịch vụ quản lý localStorage (cart, user, orders)
│       ├── components/
│       │   ├── quickview.js               # Popup chi tiết sản phẩm, quy cách, topping
│       │   └── cart-drawer.js             # Mini-cart bay ra từ cạnh phải
│       ├── pages/
│       │   ├── cart.js                    # Nghiệp vụ trang giỏ hàng
│       │   ├── checkout.js                # Nghiệp vụ đặt hàng & thanh toán
│       │   └── auth.js                    # Nghiệp vụ xác thực khách hàng
│       ├── vendor/
│       │   └── lucide.min.js              # Thư viện icon Lucide
│       └── main.js                        # Controller catalog & router Storefront
│
├── backend/                               # Mã nguồn Spring Boot 3 + MySQL 8 sau này
│   └── README.md                          # Hướng dẫn kiến trúc & thiết lập backend
├── docs/                                  # Tài liệu kỹ thuật
│   ├── API_CONTRACT.md                    # Hợp đồng REST API Storefront
│   ├── ADMIN_API_SPEC.md                  # Đặc tả REST API Quản trị
│   └── ARCHITECTURE.md                    # Tài liệu kiến trúc này
├── data/                                  # Dữ liệu nguồn
│   ├── schema.sql                         # Script DDL khởi tạo MySQL 8
│   ├── products_catalog.json              # Dữ liệu JSON 47 SP + 16 topping
│   └── README.md
├── tests/                                 # Kịch bản kiểm thử E2E tự động
└── tools/                                 # Công cụ phát triển local
    └── server.py                          # Dev Server Python URL-rewriting & SPA fallback
```
