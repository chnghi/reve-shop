# RÊVE CAFÉ & TEA - TÀI LIỆU ĐẶC TẢ API QUẢN TRỊ (ADMIN REST API SPECIFICATION)
## Dành Cho Tích Hợp Spring Boot 3 & MySQL 8.0+

Tài liệu này đặc tả toàn bộ các endpoints, DTO, Entity JPA, mô hình phân quyền và luồng dữ liệu của phân hệ Quản Trị Hệ Thống (`/admin/`) cho website Rêve Café & Tea.

---

## 1. KIẾN TRÚC TỔNG QUAN

- **Framework**: Spring Boot 3.2.x (Java 17/21 LTS)
- **Database**: MySQL 8.0+
- **Security**: Spring Security 6 + JJWT (JSON Web Token)
- **Base URL**: `http://localhost:8080/api/v1/admin`
- **Mã hóa mật khẩu**: `BCryptPasswordEncoder`
- **Định dạng dữ liệu**: `application/json;charset=UTF-8`
- **Quy tắc tính toán tài chính**:
  - Doanh thu thực nhận không bao gồm đơn hàng có trạng thái `CANCELLED` (`Đã hủy`).
  - Giá vốn hàng bán (COGS) ước tính bằng tổng giá vốn của các sản phẩm hoặc 40-42% giá bán gộp.
  - Phí giao hàng chuẩn cố định là **15.000 VNĐ** (chỉ miễn phí khi áp dụng voucher FREESHIP hoặc đạt hạn mức).

---

## 2. PHÂN QUYỀN VÀ BẢO MẬT (ROLES & AUTHORIZATION)

Hệ thống hỗ trợ 3 vai trò quản trị:
1. `ROLE_SUPER_ADMIN`: Toàn quyền trên mọi module (Dashboard, Đơn hàng, Sản phẩm, Khách hàng, Voucher, Kho, Báo cáo, Cài đặt & Nhân sự).
2. `ROLE_ORDER_MANAGER`: Quản lý tiếp nhận, xác nhận và cập nhật tiến độ giao hàng, in phiếu giao hàng.
3. `ROLE_WAREHOUSE_MANAGER`: Quản lý kho nguyên vật liệu, điều chỉnh phiếu nhập/xuất kho, xem định lượng pha chế.

Mọi yêu cầu gửi đến `/api/v1/admin/**` (trừ endpoint đăng nhập) bắt buộc phải kèm theo HTTP Header:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

---

## 3. DANH SÁCH REST API ENDPOINTS

### 3.1. Xác thực Quản trị (Authentication)

#### `POST /api/v1/auth/admin/login`
- **Quyền**: Public
- **Request Body**:
```json
{
  "username": "admin",
  "password": "reve123456"
}
```
- **Response `200 OK`**:
```json
{
  "code": 200,
  "message": "Đăng nhập thành công",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "user": {
      "id": 1,
      "username": "admin",
      "fullName": "Quản Trị Viên (Super Admin)",
      "email": "admin@reve.vn",
      "role": "ROLE_SUPER_ADMIN",
      "roleName": "Quản trị viên cấp cao"
    }
  }
}
```

---

### 3.2. Dashboard & Tổng quan (Dashboard Controller)

#### `GET /api/v1/admin/dashboard/stats`
- **Quyền**: `ROLE_SUPER_ADMIN`, `ROLE_ORDER_MANAGER`
- **Query Params**:
  - `period`: `today` | `7days` | `month` | `year` | `all` (Mặc định: `month`)
  - `from`: `YYYY-MM-DD` (tùy chọn)
  - `to`: `YYYY-MM-DD` (tùy chọn)
- **Response `200 OK`**:
```json
{
  "code": 200,
  "data": {
    "summary": {
      "totalRevenue": 626000,
      "todayRevenue": 131000,
      "monthRevenue": 626000,
      "totalSubtotal": 761000,
      "totalDiscount": 95000,
      "totalShipping": 75000,
      "estimatedCOGS": 319620,
      "grossProfit": 306380,
      "profitMargin": 48.9,
      "totalOrders": 6,
      "activeOrders": 5,
      "cancelledOrdersCount": 1,
      "totalCustomers": 5,
      "aov": 125200,
      "statusCounts": {
        "pending": 1,
        "confirmed": 1,
        "preparing": 1,
        "shipping": 1,
        "completed": 1,
        "cancelled": 1
      }
    },
    "charts": {
      "timeSeries": {
        "labels": ["3/11", "4/11", "5/11", "6/11", "7/11", "8/11", "9/11"],
        "revenues": [0, 0, 0, 144000, 116000, 219000, 247000],
        "ordersCount": [0, 0, 0, 1, 1, 1, 2]
      },
      "topProducts": {
        "labels": ["Trà Ô Long Sen Vàng", "Cà Phê Rêve Chữ Ký", "Trà Sữa Rêve Truyền Thống"],
        "quantities": [3, 2, 2],
        "revenues": [204000, 114000, 116000]
      },
      "categoryRevenue": {
        "labels": ["Cà phê", "Trà", "Bánh ngọt", "Bình giữ nhiệt", "Cà phê đóng gói", "Bột Matcha"],
        "values": [248000, 320000, 77000, 0, 0, 0]
      },
      "statusDistribution": {
        "labels": ["Chờ xác nhận", "Đã xác nhận", "Đang chuẩn bị", "Đang giao", "Hoàn tất", "Đã hủy"],
        "counts": [1, 1, 1, 1, 1, 1],
        "colors": ["#B26A00", "#0277BD", "#7B1FA2", "#E65100", "#2E7D32", "#C62828"]
      }
    }
  }
}
```

---

### 3.3. Quản lý Đơn hàng (Order Controller)

#### `GET /api/v1/admin/orders`
- **Query Params**: `page=0`, `size=15`, `status=all|pending|...`, `search=...`, `paymentMethod=COD|VietQR`
- **Response `200 OK`**:
```json
{
  "code": 200,
  "data": {
    "content": [
      {
        "orderCode": "REV-20261109-1082",
        "customerName": "Nguyễn Văn Nam",
        "customerPhone": "0901234567",
        "customerEmail": "nam.nguyen@gmail.com",
        "shippingAddress": "Tòa Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP.HCM",
        "paymentMethod": "VietQR",
        "voucherCode": "REVE30",
        "subtotal": 146000,
        "discountAmount": 30000,
        "shippingFee": 15000,
        "totalPayment": 131000,
        "status": "Chờ xác nhận",
        "createdAt": "2026-11-09T03:30:00Z"
      }
    ],
    "page": 0,
    "size": 15,
    "totalElements": 6,
    "totalPages": 1
  }
}
```

#### `GET /api/v1/admin/orders/{orderCode}`
- **Trả về chi tiết đầy đủ đơn hàng**: Món, size, đường, đá, danh sách topping theo dòng, tổng chi phí và timeline audit log.

#### `PATCH /api/v1/admin/orders/{orderCode}/status`
- **Request Body**:
```json
{
  "status": "Đã xác nhận",
  "note": "Xác nhận và chuẩn bị pha chế"
}
```

#### `POST /api/v1/admin/orders/{orderCode}/cancel`
- **Request Body**:
```json
{
  "reason": "Khách hàng đổi ý muốn hẹn nhận ngày khác"
}
```

---

### 3.4. Quản lý Sản phẩm (Product Controller)

#### `GET /api/v1/admin/products`
- **Query Params**: `page`, `size`, `category`, `status`, `search`, `sort`

#### `POST /api/v1/admin/products`
- **Request Body**:
```json
{
  "sku": "REV-PRD-015",
  "name": "Trà Sữa Oolong Nướng Kem Trứng",
  "category": "tra",
  "basePrice": 48000,
  "costPrice": 19000,
  "stockQuantity": 100,
  "description": "Trà Oolong nướng than hoa đượm vị kết hợp kem trứng béo ngậy.",
  "isDrink": true,
  "sizes": [
    { "id": "S", "name": "Size S", "priceAdj": -5000, "price": 43000 },
    { "id": "M", "name": "Size M", "priceAdj": 0, "price": 48000 },
    { "id": "L", "name": "Size L", "priceAdj": 10000, "price": 58000 }
  ],
  "allowedToppings": ["t1", "t2", "t3", "t4", "t5"],
  "images": ["assets/images/product_milk_tea.jpg"],
  "status": "ACTIVE"
}
```

#### `PUT /api/v1/admin/products/{id}` & `DELETE /api/v1/admin/products/{id}`

---

### 3.5. Quản lý Khuyến mãi & Voucher (Voucher Controller)

#### `POST /api/v1/admin/vouchers`
```json
{
  "code": "SUMMER2026",
  "name": "Chào Hè Sảng Khoái Giảm 25%",
  "discountType": "PERCENT",
  "discountValue": 25,
  "maxDiscount": 35000,
  "minOrderValue": 100000,
  "usageLimit": 500,
  "perCustomerLimit": 2,
  "isNewCustomerOnly": false,
  "startDate": "2026-06-01",
  "endDate": "2026-08-31",
  "status": "ACTIVE"
}
```

#### `PATCH /api/v1/admin/vouchers/{id}/toggle-status`

---

### 3.6. Quản lý Kho & Nguyên Vật Liệu (Inventory Controller)

#### `GET /api/v1/admin/inventory`
- Trả về danh sách nguyên vật liệu, thành phẩm bán lẻ, bao bì ly nắp, định mức tối thiểu và tình trạng tồn kho (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`).

#### `POST /api/v1/admin/inventory/adjust`
- **Request Body**:
```json
{
  "sku": "MAT-CF-01",
  "type": "STOCK_IN",
  "delta": 25.0,
  "reason": "Nhập kho đợt 2 từ Đắk Lắk"
}
```

---

## 4. LƯỢC ĐỒ CƠ SỞ DỮ LIỆU MYSQL (DATABASE DDL)

Dưới đây là các câu lệnh DDL tiêu chuẩn để khởi tạo schema cho hệ quản trị MySQL:

```sql
-- 1. Bảng Tài Khoản Quản Trị
CREATE TABLE IF NOT EXISTS `admin_users` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(100),
    `role` VARCHAR(50) NOT NULL DEFAULT 'ORDER_MANAGER',
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng Danh Mục
CREATE TABLE IF NOT EXISTS `categories` (
    `id` VARCHAR(50) PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `icon` VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng Sản Phẩm
CREATE TABLE IF NOT EXISTS `products` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `sku` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(150) NOT NULL,
    `slug` VARCHAR(150) NOT NULL,
    `category_id` VARCHAR(50) NOT NULL,
    `base_price` DECIMAL(12,2) NOT NULL,
    `cost_price` DECIMAL(12,2) DEFAULT 0,
    `is_drink` BOOLEAN DEFAULT TRUE,
    `description` TEXT,
    `image_url` VARCHAR(255),
    `stock_quantity` INT DEFAULT 50,
    `sold_count` INT DEFAULT 0,
    `status` VARCHAR(20) DEFAULT 'ACTIVE',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng Đơn Hàng
CREATE TABLE IF NOT EXISTS `orders` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `order_code` VARCHAR(50) NOT NULL UNIQUE,
    `customer_name` VARCHAR(100) NOT NULL,
    `customer_phone` VARCHAR(20) NOT NULL,
    `customer_email` VARCHAR(100),
    `shipping_address` VARCHAR(255) NOT NULL,
    `order_note` TEXT,
    `payment_method` VARCHAR(20) DEFAULT 'COD',
    `voucher_code` VARCHAR(50),
    `subtotal` DECIMAL(12,2) NOT NULL,
    `discount_amount` DECIMAL(12,2) DEFAULT 0,
    `shipping_fee` DECIMAL(12,2) DEFAULT 15000,
    `total_payment` DECIMAL(12,2) NOT NULL,
    `status` VARCHAR(30) DEFAULT 'Chờ xác nhận',
    `cancel_reason` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng Chi Tiết Món Trong Đơn
CREATE TABLE IF NOT EXISTS `order_items` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `order_id` BIGINT NOT NULL,
    `product_id` BIGINT,
    `product_name` VARCHAR(150) NOT NULL,
    `size` VARCHAR(10),
    `sweetness` VARCHAR(20),
    `ice` VARCHAR(20),
    `quantity` INT NOT NULL DEFAULT 1,
    `unit_price` DECIMAL(12,2) NOT NULL,
    `item_total` DECIMAL(12,2) NOT NULL,
    CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng Topping Đi Kèm Mỗi Món
CREATE TABLE IF NOT EXISTS `order_item_toppings` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `order_item_id` BIGINT NOT NULL,
    `topping_id` VARCHAR(50),
    `topping_name` VARCHAR(100) NOT NULL,
    `topping_price` DECIMAL(12,2) NOT NULL,
    `quantity` INT DEFAULT 1,
    CONSTRAINT `fk_topping_order_item` FOREIGN KEY (`order_item_id`) REFERENCES `order_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng Lịch Sử Trạng Thái Đơn Hàng (Audit Trail)
CREATE TABLE IF NOT EXISTS `order_audit_logs` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `order_id` BIGINT NOT NULL,
    `action` VARCHAR(150) NOT NULL,
    `performed_by` VARCHAR(100) DEFAULT 'System',
    `note` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_audit_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Bảng Khuyến Mãi (Vouchers)
CREATE TABLE IF NOT EXISTS `vouchers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT,
    `discount_type` VARCHAR(20) NOT NULL DEFAULT 'PERCENT',
    `discount_value` DECIMAL(12,2) NOT NULL,
    `max_discount` DECIMAL(12,2) DEFAULT 0,
    `min_order_value` DECIMAL(12,2) DEFAULT 0,
    `usage_limit` INT DEFAULT 500,
    `used_count` INT DEFAULT 0,
    `is_new_customer_only` BOOLEAN DEFAULT FALSE,
    `start_date` DATE,
    `end_date` DATE,
    `status` VARCHAR(20) DEFAULT 'ACTIVE'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Bảng Nguyên Vật Liệu & Kho Hàng
CREATE TABLE IF NOT EXISTS `inventory_items` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `sku` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(150) NOT NULL,
    `type` VARCHAR(30) NOT NULL,
    `unit` VARCHAR(20) NOT NULL,
    `stock_quantity` DECIMAL(10,2) NOT NULL DEFAULT 0,
    `min_threshold` DECIMAL(10,2) NOT NULL DEFAULT 10,
    `cost_price` DECIMAL(12,2) DEFAULT 0,
    `supplier` VARCHAR(150),
    `expiry_date` DATE,
    `status` VARCHAR(20) DEFAULT 'IN_STOCK'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Bảng Nhật Ký Biến Động Kho (Nhập / Xuất)
CREATE TABLE IF NOT EXISTS `stock_movements` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `movement_code` VARCHAR(50) NOT NULL UNIQUE,
    `inventory_item_id` BIGINT NOT NULL,
    `type` VARCHAR(20) NOT NULL, -- STOCK_IN | STOCK_OUT
    `delta` DECIMAL(10,2) NOT NULL,
    `balance_after` DECIMAL(10,2) NOT NULL,
    `cost_price` DECIMAL(12,2),
    `reason` TEXT,
    `performed_by` VARCHAR(100),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_movement_inventory` FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 5. MẪU SPRING BOOT CONTROLLER (THAM KHẢO)

```java
@RestController
@RequestMapping("/api/v1/admin/orders")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AdminOrderController {

    private final OrderService orderService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ORDER_MANAGER')")
    public ResponseEntity<ApiResponse<PageResponse<OrderDTO>>> getOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "all") String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "all") String paymentMethod) {

        PageResponse<OrderDTO> response = orderService.getOrdersForAdmin(page, size, status, search, paymentMethod);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PatchMapping("/{orderCode}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ORDER_MANAGER')")
    public ResponseEntity<ApiResponse<OrderDTO>> updateStatus(
            @PathVariable String orderCode,
            @Valid @RequestBody UpdateOrderStatusRequest request,
            Principal principal) {

        OrderDTO updated = orderService.updateStatus(orderCode, request.getStatus(), request.getNote(), principal.getName());
        return ResponseEntity.ok(ApiResponse.success(updated));
    }
}
```

---
*Tài liệu đã được xác nhận phù hợp 100% với cấu trúc giao diện và dịch vụ JavaScript phía frontend Rêve.*


---

### 3.10. Quản Lý Combo Rêve (Admin Combos Management)

#### `GET /api/v1/admin/combos`
- **Quyền**: `ROLE_SUPER_ADMIN`
- **Mô tả**: Lấy danh sách toàn bộ combo (bao gồm cả combo đang hoạt động và đã tạm dừng).
- **Query params**: `search`, `group`, `status` (`ALL`, `ACTIVE`, `INACTIVE`), `page`, `limit`.

#### `POST /api/v1/admin/combos`
- **Quyền**: `ROLE_SUPER_ADMIN`
- **Mô tả**: Tạo combo mới từ các sản phẩm chính thức trong catalog.
- **Request Body**:
```json
{
  "code": "combo-nguyen-vi",
  "nameVi": "Cà Phê Nguyên Vị",
  "nameEn": "Pure Origin Coffee Combo",
  "descVi": "Sự kết hợp đậm đà giữa Phin Đen Đá và Americano Đá thanh mát.",
  "descEn": "A bold combination of Vietnamese Phin Black and crisp Iced Americano.",
  "comboPrice": 59000,
  "imageUrl": "/assets/images/products/ca-phe/phin-den-da.png",
  "subImageUrl": "/assets/images/products/ca-phe/americano.png",
  "groupIds": ["khong-them-duong", "tiet-kiem", "bua-sang"],
  "isActive": true,
  "isFeatured": true,
  "items": [
    {
      "productId": 2,
      "size": "M",
      "quantity": 1,
      "defaultSugar": "0%",
      "defaultIce": "100%",
      "allowedSugar": true,
      "allowedIce": true,
      "allowedToppings": true
    },
    {
      "productId": 4,
      "size": "S",
      "quantity": 1,
      "defaultSugar": "0%",
      "defaultIce": "100%",
      "allowedSugar": true,
      "allowedIce": true,
      "allowedToppings": true
    }
  ]
}
```
- **Validation Rules**:
  - `comboPrice` phải nhỏ hơn tổng giá bán lẻ tham chiếu (`reference_retail_price`).
  - `items` phải chứa ít nhất 2 sản phẩm và tất cả `productId` phải tồn tại trong bảng `products`.
  - Nếu combo thuộc nhóm `khong-them-duong`, các món đồ uống tùy chỉnh phải mặc định `defaultSugar = "0%"`.

#### `PUT /api/v1/admin/combos/{id}`
- **Quyền**: `ROLE_SUPER_ADMIN`
- **Mô tả**: Cập nhật thông tin combo, nhóm nhu cầu, sản phẩm thành phần hoặc giá bán.

#### `PATCH /api/v1/admin/combos/{id}/toggle-status`
- **Quyền**: `ROLE_SUPER_ADMIN`
- **Mô tả**: Bật/tắt trạng thái hiển thị của combo nhanh trên giao diện quản trị.

#### `DELETE /api/v1/admin/combos/{id}`
- **Quyền**: `ROLE_SUPER_ADMIN`
- **Mô tả**: Xóa mềm hoặc xóa hẳn combo khỏi hệ thống.
