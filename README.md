# Rêve Café & Tea — Hệ Thống Thương Mại Điện Tử & Quản Trị Chuỗi F&B

Dự án thương mại điện tử đa kênh (Omnichannel) và quản trị chuỗi cửa hàng cho thương hiệu **Rêve Café & Tea**, hoạt động trên 3 thị trường (TP.HCM, Hà Nội, Đà Nẵng) với 6 chi nhánh.

## 1. Công nghệ sử dụng

| Thành phần | Hiện trạng | Mục tiêu tích hợp |
| :--- | :--- | :--- |
| **Frontend Storefront & Admin** | HTML5, CSS3, Vanilla JavaScript (ES6+), Lucide Icons | Giữ nguyên, chuyển adapter sang REST API |
| **Dữ liệu hiện tại trên Frontend** | `frontend/admin/data/*.json` + `localStorage` / `sessionStorage` | Đồng bộ qua REST API |
| **Backend** | Chưa triển khai (mới có tài liệu thiết kế tại `backend/`) | Java Spring Boot 3, Spring Security (JWT, BCrypt) |
| **Cơ sở dữ liệu** | PostgreSQL 17.11 (`reve_shop_v2_repair_test`, 65 bảng) | Kết nối qua JPA / Hibernate |

## 2. Cấu trúc thư mục chính

```text
Reve/
├── README.md
├── backend/                     # Tài liệu định hướng kiến trúc Spring Boot 3
├── docs/                        # Tài liệu kỹ thuật chính thức
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_CONTRACT.md
│   ├── ADMIN_GUIDE.md
│   └── REVE_DB_02B_ERD_V2.md
├── frontend/
│   ├── pages/                   # Giao diện khách hàng (Storefront)
│   ├── admin/                   # Giao diện quản trị 16 phân hệ (/admin/)
│   ├── assets/                  # Logo và hình ảnh sản phẩm
│   ├── css/
│   └── js/
└── tools/
    └── server.py                # Dev server local hỗ trợ URL rewrite
```

## 3. Chạy giao diện cục bộ (Frontend Mock)

```bash
python tools/server.py 3000
```

Truy cập trên trình duyệt:
- **Storefront (khách hàng):** `http://localhost:3000/`
  - Trang chủ & thực đơn: `/index.html`
  - Giỏ hàng: `/cart.html`
  - Thanh toán: `/checkout.html`
  - Tài khoản & đơn hàng: `/account.html`
  - Đăng nhập / Đăng ký: `/login.html`, `/register.html`
- **Admin (quản trị nội bộ):**
  - Đăng nhập quản trị: `http://localhost:3000/admin/login.html`
  - Chọn vai trò (chế độ demo): `http://localhost:3000/admin/role-select.html`
  - Trang quản trị chính: `http://localhost:3000/admin/#dashboard`

> Lưu ý: Giao diện hiện tại chạy hoàn toàn bằng dữ liệu JSON tĩnh (`frontend/admin/data/*.json`) kết hợp trạng thái trình duyệt (`localStorage` / `sessionStorage`), chưa kết nối trực tiếp với Spring Boot và PostgreSQL.

## 4. Database được bàn giao riêng

GitHub chỉ chứa mã nguồn ứng dụng và tài liệu kỹ thuật. Database, backup, bộ SQL, generator, config và dữ liệu nguồn nằm trong gói `REVE_HANDOVER/database/`, không có trong bản clone.

- Chạy Frontend không cần PostgreSQL hoặc thư mục `data/` cấp gốc. Giữ nguyên `frontend/admin/data/` và dữ liệu JS/JSON đi kèm Frontend.
- Khôi phục database theo `HUONG_DAN_BAN_GIAO.md` trong gói riêng. Backup cuối cùng nằm tại `database/data/v2/backup/reve_shop_v2_final.backup`.
- Bộ 10 script SQL nằm tại `database/data/v2/`; generator và config giữ nguyên cấu trúc phụ thuộc. Không chạy lại schema/seed sau khi phục hồi backup đầy đủ.
- Chi tiết cấu trúc và quy tắc dữ liệu: [DATABASE.md](docs/DATABASE.md).

## 5. Tài liệu kỹ thuật

- [Kiến trúc hệ thống](docs/ARCHITECTURE.md)
- [Cơ sở dữ liệu PostgreSQL V2](docs/DATABASE.md)
- [Sơ đồ ERD PostgreSQL V2](docs/REVE_DB_02B_ERD_V2.md)
- [Hợp đồng REST API (Đề xuất)](docs/API_CONTRACT.md)
- [Hướng dẫn hệ thống Admin & Phân quyền](docs/ADMIN_GUIDE.md)
