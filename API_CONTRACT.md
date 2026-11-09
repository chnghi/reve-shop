# RÊVE MILK TEA - TÀI LIỆU HỢP ĐỒNG API (API CONTRACT)
**Dành cho Backend:** Java Spring Boot, Spring Security & MySQL  
**Người phụ trách Backend:** Lộc  
**Người phụ trách Frontend:** Thành viên UI/UX & Frontend  
**Phiên bản:** 1.0.0  
**Base URL dự kiến:** `http://localhost:8080/api/v1`

---

## 1. NGUYÊN TẮC THIẾT KẾ REST API

- Tất cả dữ liệu gửi và nhận đều ở định dạng **JSON** (`Content-Type: application/json; charset=UTF-8`).
- Sử dụng đúng HTTP Method:
  - `GET`: Lấy dữ liệu.
  - `POST`: Tạo mới tài nguyên (đặt hàng, thêm sản phẩm, v.v.).
  - `PUT`: Cập nhật toàn bộ tài nguyên.
  - `PATCH`: Cập nhật một phần.
  - `DELETE`: Xóa tài nguyên.
- Định dạng tiền tệ: Số nguyên `Long` hoặc `BigDecimal` (đơn vị VNĐ, ví dụ `45000`).
- Mã trạng thái chuẩn HTTP:
  - `200 OK`: Thành công.
  - `201 Created`: Tạo mới thành công (đặt hàng thành công).
  - `400 Bad Request`: Dữ liệu gửi lên không hợp lệ.
  - `404 Not Found`: Không tìm thấy tài nguyên.
  - `500 Internal Server Error`: Lỗi hệ thống.

---

## 2. CẤU TRÚC PHẢN HỒI CHUNG (COMMON API RESPONSE WRAPPER)

Mọi API trả về đều tuân theo wrapper chuẩn:

```json
{
  "success": true,
  "message": "Thành công",
  "data": { ... },
  "timestamp": "2026-11-07T14:30:00"
}
```

Nếu có lỗi:

```json
{
  "success": false,
  "message": "Không tìm thấy sản phẩm có ID: 99",
  "data": null,
  "timestamp": "2026-11-07T14:30:00"
}
```

---

## 3. CẤU TRÚC DỮ LIỆU (DATA TRANSFER OBJECTS - DTO)

### 3.1. Cấu trúc Danh mục (CategoryDTO)
```json
{
  "id": "milktea",
  "name": "Trà sữa",
  "slug": "tra-sua",
  "icon": "cup-soda",
  "displayOrder": 1,
  "active": true
}
```

### 3.2. Cấu trúc Kích cỡ (SizeDTO)
```json
{
  "id": "M",
  "name": "Size M (Tiêu chuẩn)",
  "priceAdjustment": 0
}
```

```json
{
  "id": "L",
  "name": "Size L (Lớn)",
  "priceAdjustment": 10000
}
```

### 3.3. Cấu trúc Topping (ToppingDTO)
```json
{
  "id": 1,
  "code": "t1",
  "name": "Trân châu đường đen hoàng gia",
  "price": 8000,
  "inStock": true
}
```

### 3.4. Cấu trúc Sản phẩm đầy đủ (ProductDTO)
```json
{
  "id": 1,
  "name": "Trà Sữa Rêve Chữ Ký",
  "slug": "tra-sua-reve-chu-ky",
  "category": {
    "id": "milktea",
    "name": "Trà sữa"
  },
  "basePrice": 45000,
  "description": "Hương vị trà đen ủ lạnh kết hợp kem sữa Pháp mịn màng và trân châu đường đen ấm nóng mềm dẻo.",
  "image": "/assets/images/milktea_hero.jpg",
  "badge": "Bán chạy",
  "isBestseller": true,
  "isNew": false,
  "rating": 4.9,
  "soldCount": 1420,
  "inStock": true,
  "availableSizes": [
    { "id": "M", "name": "Size M (Tiêu chuẩn)", "priceAdjustment": 0 },
    { "id": "L", "name": "Size L (Lớn)", "priceAdjustment": 10000 }
  ],
  "availableToppings": [
    { "id": 1, "code": "t1", "name": "Trân châu đường đen hoàng gia", "price": 8000 },
    { "id": 2, "code": "t2", "name": "Trân châu trắng 3Q giòn dai", "price": 10000 },
    { "id": 3, "code": "t3", "name": "Kem Cheese phô mai béo ngậy", "price": 12000 },
    { "id": 4, "code": "t4", "name": "Pudding trứng nướng mềm mịn", "price": 9000 },
    { "id": 5, "code": "t5", "name": "Thạch củ năng tươi cắn giòn", "price": 9000 }
  ]
}
```

---

## 4. CẤU TRÚC GIỎ HÀNG VÀ ĐẶT HÀNG (ORDER DTO)

### 4.1. Cấu trúc 1 món trong giỏ hàng (CartItemDTO)
```json
{
  "productId": 1,
  "productName": "Trà Sữa Rêve Chữ Ký",
  "size": "L",
  "sugar": "70%",
  "ice": "100%",
  "selectedToppingIds": [1, 3],
  "unitPrice": 67000,
  "quantity": 2,
  "totalPrice": 134000,
  "note": "Ít đá riêng"
}
```

### 4.2. Dữ liệu gửi lên khi tạo đơn hàng (CreateOrderRequestDTO)
**Endpoint:** `POST /api/v1/orders`

```json
{
  "customerName": "Nguyễn Văn A",
  "customerPhone": "0901234567",
  "customerEmail": "nguyenvana@gmail.com",
  "shippingAddress": "123 Nguyễn Thị Minh Khai, Phường Bến Nghé, Quận 1, TP. HCM",
  "orderNote": "Giao giờ hành chính, gọi trước khi đến",
  "paymentMethod": "COD",
  "voucherCode": "REVE30",
  "items": [
    {
      "productId": 1,
      "size": "L",
      "sugar": "70%",
      "ice": "100%",
      "toppingIds": [1, 3],
      "quantity": 2,
      "unitPrice": 67000,
      "note": "Cho đá riêng"
    },
    {
      "productId": 3,
      "size": "M",
      "sugar": "50%",
      "ice": "70%",
      "toppingIds": [],
      "quantity": 1,
      "unitPrice": 49000,
      "note": ""
    }
  ],
  "subtotal": 183000,
  "discountAmount": 30000,
  "shippingFee": 15000,
  "totalPayment": 168000
}
```

### 4.3. Phản hồi khi đặt hàng thành công (OrderResponseDTO)
```json
{
  "success": true,
  "message": "Đặt hàng thành công!",
  "data": {
    "orderCode": "REV-20261107-0089",
    "createdAt": "2026-11-07T14:35:12",
    "customerName": "Nguyễn Văn A",
    "customerPhone": "0901234567",
    "shippingAddress": "123 Nguyễn Thị Minh Khai, Phường Bến Nghé, Quận 1, TP. HCM",
    "paymentMethod": "COD",
    "status": "PENDING",
    "statusName": "Chờ xác nhận",
    "totalPayment": 168000
  }
}
```

---

## 5. DANH SÁCH REST API FRONTEND DỰ KIẾN SỬ DỤNG

### 5.1. Danh mục sản phẩm (Categories)
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Lấy danh sách toàn bộ danh mục đồ uống |
| `GET` | `/api/v1/categories/{id}/products` | Lấy danh sách đồ uống thuộc danh mục |

### 5.2. Sản phẩm đồ uống (Products)
| Method | Endpoint | Query Params | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | `category`, `search`, `sort`, `page`, `limit` | Lấy danh sách đồ uống có phân trang & tìm kiếm |
| `GET` | `/api/v1/products/bestsellers` | - | Lấy danh sách đồ uống bán chạy nhất |
| `GET` | `/api/v1/products/new-arrivals`| - | Lấy danh sách đồ uống mới ra mắt |
| `GET` | `/api/v1/products/{id}` | - | Lấy chi tiết đồ uống kèm options |

### 5.3. Kích cỡ & Topping (Customization Options)
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/v1/toppings` | Lấy danh sách topping còn hàng |
| `GET` | `/api/v1/sizes` | Lấy danh sách size và phụ thu |

### 5.4. Mã giảm giá (Promotions & Vouchers)
| Method | Endpoint | Body | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/vouchers/apply` | `{"code": "REVE30", "orderAmount": 150000}` | Kiểm tra và tính số tiền giảm giá |

### 5.5. Đơn hàng (Orders)
| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `POST` | `/api/v1/orders` | Tạo đơn hàng mới từ Frontend |
| `GET` | `/api/v1/orders/{orderCode}` | Tra cứu chi tiết và trạng thái đơn hàng theo mã |
| `GET` | `/api/v1/orders/history` | Lịch sử đơn hàng của khách hàng (khi đã login) |

---

## 6. LƯU Ý KHI TÍCH HỢP (NOTES FOR BACKEND)

1. **CORS:** Cần cấu hình `@CrossOrigin(origins = "*")` hoặc `CorsConfigurationSource` trong Spring Security để Frontend gọi API không bị chặn cross-origin.
2. **Mock Data:** Frontend đã xây dựng đầy đủ `products.js` và logic đồng bộ giỏ hàng `cart.js`. Lộc có thể dùng đúng dữ liệu mẫu trong `products.js` để seed vào database MySQL qua `data.sql` hoặc Migration Liquibase/Flyway.
