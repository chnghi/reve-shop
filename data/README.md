# DỮ LIỆU NGUỒN DỰ ÁN RÊVE CAFÉ & TEA

Thư mục này chứa toàn bộ dữ liệu nguồn và lược đồ cơ sở dữ liệu cho dự án Rêve Café & Tea:

## 1. Các tệp tin trong thư mục:
- `schema.sql`: Script khởi tạo cơ sở dữ liệu MySQL 8.0+ (11 bảng quan hệ) tương thích với Spring Boot 3 và Hibernate JPA.
- `products_catalog.json`: Bảng kê 47 sản phẩm và 16 topping chính thức đã được chuẩn hóa dưới dạng JSON, phục vụ việc seed dữ liệu backend và kiểm thử API.
- `Rêve_SP.xlsx`: File Excel gốc từ nghiệp vụ (chứa hình ảnh nhúng, được bỏ qua trong Git repository bằng `.gitignore` để tránh phình to kích thước repo).

## 2. Quy trình đồng bộ dữ liệu:
1. File Excel `Rêve_SP.xlsx` là nguồn chân lý nghiệp vụ từ khách hàng.
2. Dữ liệu được trích xuất thành `products_catalog.json` và lớp dữ liệu `frontend/js/data/products.js`.
3. Backend Spring Boot khi khởi động có thể sử dụng `schema.sql` hoặc `CommandLineRunner` nạp `products_catalog.json` vào database MySQL.
