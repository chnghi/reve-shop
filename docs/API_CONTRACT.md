# RÊVE CAFÉ & TEA - TÀI LIỆU HỢP ĐỒNG API (API CONTRACT v2.0)
**Dành cho Backend:** Java Spring Boot 3, Spring Security 6 & MySQL 8  
**Kiến trúc:** RESTful API  
**Base URL:** `http://localhost:8080/api/v1`  
**Phiên bản:** 2.0.0 (Cập nhật danh mục chính thức: 47 sản phẩm & 16 topping)

---

## 1. NGUYÊN TẮC THIẾT KẾ REST API
- Tất cả payload đều ở định dạng **JSON** (`Content-Type: application/json; charset=UTF-8`).
- Mã trạng thái chuẩn HTTP: `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `500 Internal Server Error`.
- Tiền tệ: Đơn vị VNĐ (`Long` hoặc `BigDecimal`).
- Cấu trúc phản hồi chuẩn (Response Wrapper):
```json
{
  "success": true,
  "message": "Thành công",
  "data": { ... },
  "timestamp": "2026-11-09T20:00:00"
}
```

---

## 2. DANH MỤC NGÀNH HÀNG (CATEGORIES)
Hệ thống gồm 6 danh mục chính:
1. `ca-phe`: Cà phê (11 sản phẩm)
2. `tra`: Trà & Trà sữa (14 sản phẩm)
3. `banh-ngot`: Bánh ngọt (8 sản phẩm)
4. `phu-kien-reve`: Phụ kiện Rêve (7 sản phẩm)
5. `ca-phe-dong-goi`: Cà phê đóng gói (4 sản phẩm)
6. `bot-matcha`: Bột Matcha (3 sản phẩm)

---

## 3. DANH SÁCH ENDPOINTS STOREFRONT CHÍNH

### 3.1. Danh mục sản phẩm (Categories)
- `GET /api/v1/categories`: Lấy toàn bộ 6 danh mục kèm số lượng sản phẩm.
- `GET /api/v1/categories/{slug}`: Lấy thông tin chi tiết một danh mục.

### 3.2. Sản phẩm (Products)
- `GET /api/v1/products`: Lấy danh sách sản phẩm.
  - Query params: `category`, `search`, `sort` (`default`, `name_asc`, `name_desc`, `price_asc`, `price_desc`, `newest`), `page`, `limit`.
- `GET /api/v1/products/{idOrSlug}`: Lấy chi tiết sản phẩm kèm quy cách (variants), kích cỡ (sizes) và toppings được phép chọn.

### 3.3. Topping (Toppings)
- `GET /api/v1/toppings`: Lấy danh sách 16 topping còn hàng.

### 3.4. Giỏ hàng & Đặt hàng (Orders)
- `POST /api/v1/orders`: Tạo đơn hàng mới.
```json
{
  "customerName": "Nguyễn Văn A",
  "customerPhone": "0901234567",
  "customerEmail": "nguyenvana@gmail.com",
  "shippingAddress": "123 Đại Lộ Giấc Mơ, Quận 1, TP. HCM",
  "orderNote": "Giao giờ hành chính",
  "paymentMethod": "COD",
  "voucherCode": "REVE10",
  "items": [
    {
      "productId": 43,
      "variantId": "1kg",
      "capacity": "1kg",
      "quantity": 1,
      "unitPrice": 539000,
      "note": "Đóng gói kỹ giúp mình"
    },
    {
      "productId": 12,
      "size": "L",
      "sugar": "70%",
      "ice": "100%",
      "toppingIds": ["hat-sen"],
      "quantity": 2,
      "unitPrice": 57000,
      "note": "Ít ngọt"
    }
  ]
}
```

### 3.5. Khách hàng & Xác thực (Auth & Account)
- `POST /api/v1/auth/register`: Đăng ký tài khoản khách hàng.
- `POST /api/v1/auth/login`: Đăng nhập khách hàng, nhận JWT token.
- `GET /api/v1/account/profile`: Lấy thông tin cá nhân.
- `GET /api/v1/account/orders`: Lấy lịch sử đơn hàng của khách hàng đang đăng nhập.


### 3.6. Hệ thống Combo Rêve (Combos & Groups)
- `GET /api/v1/combos`: Lấy danh sách các gói Combo đang hoạt động (`is_active = true`).
  - Query params:
    - `group`: Mã nhóm lọc theo đối tượng (`khong-them-duong`, `nang-dong`, `eat-clean`, `bua-sang`, `tra-chieu`, `matcha-lovers`, `doi-ban`, `gia-dinh`, `tiet-kiem`).
    - `featured`: `true` (lọc các combo nổi bật).
- `GET /api/v1/combos/groups`: Lấy danh sách các nhóm nhu cầu combo kèm số lượng combo thuộc mỗi nhóm.
- `GET /api/v1/combos/{idOrCode}`: Lấy chi tiết combo, gồm các sản phẩm thành phần (tên, ảnh, size mặc định, mức đường/đá mặc định, giá bán lẻ tham chiếu).
