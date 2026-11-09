# HƯỚNG DẪN TRIỂN KHAI BACKEND SPRING BOOT 3 & MYSQL 8

> **Dự án:** Rêve Café & Tea - E-Commerce Platform  
> **Backend Framework:** Spring Boot 3.2+ (Java 17/21 LTS)  
> **Database:** MySQL 8.0+  
> **Tài liệu tham khảo:** Xem chi tiết tại `docs/API_CONTRACT.md` và `docs/ADMIN_API_SPEC.md`.

---

## 1. Cấu Trúc Khuyến Nghị Cho Mã Nguồn Backend

```
backend/
├── pom.xml (hoặc build.gradle)
├── src/
│   ├── main/
│   │   ├── java/vn/reve/
│   │   │   ├── config/              # SecurityConfig, CorsConfig, SwaggerConfig, JwtConfig
│   │   │   ├── controller/          # Storefront & Admin REST Controllers
│   │   │   │   ├── AuthController.java
│   │   │   │   ├── ProductController.java
│   │   │   │   ├── OrderController.java
│   │   │   │   └── admin/
│   │   │   │       ├── AdminDashboardController.java
│   │   │   │       ├── AdminProductController.java
│   │   │   │       └── AdminOrderController.java
│   │   │   ├── dto/                 # Request & Response DTOs
│   │   │   ├── entity/              # JPA Entities (mapping theo data/schema.sql)
│   │   │   │   ├── Product.java
│   │   │   │   ├── ProductVariant.java
│   │   │   │   ├── Order.java
│   │   │   │   ├── OrderItem.java
│   │   │   │   └── User.java
│   │   │   ├── repository/          # Spring Data JPA Repositories
│   │   │   ├── security/            # JwtTokenProvider, UserDetailsServiceImpl, JwtFilter
│   │   │   └── service/             # Business Logic Services
│   │   └── resources/
│   │       ├── application.yml      # Cấu hình DataSource, JPA, JWT, Server Port (8080)
│   │       └── db/migration/        # Flyway / Liquibase scripts (tùy chọn)
│   └── test/                        # Unit tests & Integration tests
```

---

## 2. Các Bước Khởi Tạo Backend:
1. **Cơ sở dữ liệu:** Chạy script `data/schema.sql` trên MySQL 8.0 để khởi tạo 11 bảng cơ sở dữ liệu.
2. **Seed dữ liệu mẫu:** Sử dụng file `data/products_catalog.json` để insert 47 sản phẩm và 16 topping chính thức.
3. **Cấu hình CORS:** Cho phép `http://localhost:3000` (Frontend dev server) gọi các API `/api/v1/**`.
4. **Xác thực:** Triển khai Spring Security 6 với JWT token theo đặc tả trong `docs/ADMIN_API_SPEC.md`.
