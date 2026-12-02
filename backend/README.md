# Backend — Rêve Café & Tea

Backend tích hợp dùng Java 17+, Spring Boot 3, PostgreSQL 17.11 và Spring Security. Mã nguồn Frontend hiện chạy độc lập bằng JSON/JS và trạng thái trình duyệt.

## Database và cấu hình

Database, backup cuối cùng, 10 script SQL, generator, config và dữ liệu nguồn được cung cấp riêng trong `REVE_HANDOVER/database/`. Bản clone GitHub không chứa thư mục `data/` cấp gốc.

Khôi phục theo `HUONG_DAN_BAN_GIAO.md` trong gói bàn giao. Không chạy lại schema/seed sau khi khôi phục backup đầy đủ. Sao chép `.env.example` ở repository thành `.env` hoặc dùng biến môi trường để cấu hình kết nối; không commit mật khẩu, token hoặc JWT secret.

## Tài liệu tích hợp

- [Cấu trúc và quy tắc PostgreSQL V2](../docs/DATABASE.md)
- [Sơ đồ ERD V2](../docs/REVE_DB_02B_ERD_V2.md)
- [Hợp đồng REST API](../docs/API_CONTRACT.md)
- [Kiến trúc ứng dụng](../docs/ARCHITECTURE.md)
- [Chức năng Admin và phân quyền](../docs/ADMIN_GUIDE.md)

API cần xác thực phiên, kiểm tra quyền thao tác, phạm vi thị trường/chi nhánh và trường dữ liệu nhạy cảm tại server. Ánh xạ entity và endpoint theo tài liệu V2; cấu hình Hibernate `ddl-auto=validate` để bảo toàn schema.
