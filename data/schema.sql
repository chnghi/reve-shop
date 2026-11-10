-- ==============================================================================
-- RÊVE CAFÉ & TEA - MYSQL 8.0+ DATABASE SCHEMA
-- Compatible with Spring Boot 3 & JPA Hibernate Entities
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `reve_coffee_tea` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `reve_coffee_tea`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `inventory_logs`;
DROP TABLE IF EXISTS `product_allowed_toppings`;
DROP TABLE IF EXISTS `product_variants`;
DROP TABLE IF EXISTS `product_sizes`;
DROP TABLE IF EXISTS `toppings`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `vouchers`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Categories
CREATE TABLE `categories` (
    `id` VARCHAR(50) NOT NULL,
    `slug` VARCHAR(100) NOT NULL UNIQUE,
    `name` VARCHAR(150) NOT NULL,
    `icon` VARCHAR(50) NULL,
    `display_order` INT NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Products
CREATE TABLE `products` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `category_id` VARCHAR(50) NOT NULL,
    `slug` VARCHAR(150) NOT NULL UNIQUE,
    `name` VARCHAR(255) NOT NULL,
    `price` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `description` TEXT NULL,
    `image` VARCHAR(500) NULL,
    `image_hot` VARCHAR(500) NULL,
    `image_ice` VARCHAR(500) NULL,
    `sub_category` VARCHAR(50) NULL,
    `collection_name` VARCHAR(100) NULL,
    `is_drink` BOOLEAN NOT NULL DEFAULT FALSE,
    `is_accessory` BOOLEAN NOT NULL DEFAULT FALSE,
    `is_packaged` BOOLEAN NOT NULL DEFAULT FALSE,
    `is_cake` BOOLEAN NOT NULL DEFAULT FALSE,
    `has_capacity` BOOLEAN NOT NULL DEFAULT FALSE,
    `has_color` BOOLEAN NOT NULL DEFAULT FALSE,
    `has_hot_and_ice` BOOLEAN NOT NULL DEFAULT FALSE,
    `has_sugar` BOOLEAN NOT NULL DEFAULT TRUE,
    `has_ice` BOOLEAN NOT NULL DEFAULT TRUE,
    `has_topping` BOOLEAN NOT NULL DEFAULT FALSE,
    `specification` VARCHAR(100) NULL,
    `stock` INT NOT NULL DEFAULT 50,
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Product Variants (Capacity, Volume, Packaging)
CREATE TABLE `product_variants` (
    `id` VARCHAR(100) NOT NULL,
    `product_id` BIGINT NOT NULL,
    `sku` VARCHAR(50) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `capacity` VARCHAR(50) NULL,
    `color` VARCHAR(50) NULL,
    `price` DECIMAL(12, 2) NOT NULL,
    `stock` INT NOT NULL DEFAULT 50,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (`id`, `product_id`),
    CONSTRAINT `fk_variant_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Product Sizes (S, M, L for drinks)
CREATE TABLE `product_sizes` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `size_code` VARCHAR(10) NOT NULL,
    `size_name` VARCHAR(50) NOT NULL,
    `price` DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_size_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Toppings
CREATE TABLE `toppings` (
    `id` VARCHAR(50) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `price` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `image` VARCHAR(500) NULL,
    `is_in_stock` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Product - Allowed Toppings Mapping
CREATE TABLE `product_allowed_toppings` (
    `product_id` BIGINT NOT NULL,
    `topping_id` VARCHAR(50) NOT NULL,
    PRIMARY KEY (`product_id`, `topping_id`),
    CONSTRAINT `fk_pat_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_pat_topping` FOREIGN KEY (`topping_id`) REFERENCES `toppings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Vouchers
CREATE TABLE `vouchers` (
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `type` VARCHAR(20) NOT NULL DEFAULT 'PERCENT', -- 'PERCENT' or 'FIXED' or 'FREESHIP'
    `discount_value` DECIMAL(12, 2) NOT NULL,
    `min_order_value` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `max_discount` DECIMAL(12, 2) NULL,
    `usage_limit` INT NOT NULL DEFAULT 1000,
    `used_count` INT NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `start_date` DATETIME NULL,
    `end_date` DATETIME NULL,
    PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Users & Customers
CREATE TABLE `users` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL,
    `email` VARCHAR(150) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NULL,
    `address` VARCHAR(255) NULL,
    `role` VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER', -- 'CUSTOMER', 'ROLE_SUPER_ADMIN', 'ROLE_ORDER_MANAGER', 'ROLE_WAREHOUSE_MANAGER'
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Orders
CREATE TABLE `orders` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_code` VARCHAR(50) NOT NULL UNIQUE,
    `user_id` BIGINT NULL,
    `customer_name` VARCHAR(150) NOT NULL,
    `customer_phone` VARCHAR(20) NOT NULL,
    `customer_email` VARCHAR(150) NULL,
    `shipping_address` VARCHAR(255) NOT NULL,
    `order_note` TEXT NULL,
    `payment_method` VARCHAR(30) NOT NULL DEFAULT 'COD',
    `payment_status` VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
    `order_status` VARCHAR(30) NOT NULL DEFAULT 'Chờ xác nhận',
    `subtotal` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `shipping_fee` DECIMAL(12, 2) NOT NULL DEFAULT 15000,
    `discount_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `total_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `voucher_code` VARCHAR(50) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_order_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_order_voucher` FOREIGN KEY (`voucher_code`) REFERENCES `vouchers` (`code`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Order Items
CREATE TABLE `order_items` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `product_id` BIGINT NOT NULL,
    `variant_id` VARCHAR(100) NULL,
    `product_name` VARCHAR(255) NOT NULL,
    `size` VARCHAR(10) NULL,
    `capacity` VARCHAR(50) NULL,
    `color` VARCHAR(50) NULL,
    `sugar` VARCHAR(20) NULL,
    `ice` VARCHAR(20) NULL,
    `temp` VARCHAR(20) NULL,
    `toppings_json` JSON NULL,
    `note` TEXT NULL,
    `unit_price` DECIMAL(12, 2) NOT NULL,
    `quantity` INT NOT NULL DEFAULT 1,
    `total_price` DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_item_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Inventory Stock Logs
CREATE TABLE `inventory_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `variant_id` VARCHAR(100) NULL,
    `change_type` VARCHAR(30) NOT NULL, -- 'IMPORT', 'ORDER_SALE', 'ADJUSTMENT'
    `quantity_change` INT NOT NULL,
    `previous_stock` INT NOT NULL,
    `current_stock` INT NOT NULL,
    `reference_id` VARCHAR(50) NULL,
    `note` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_log_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================================
-- 12. BẢNG NHÓM COMBO (COMBO_GROUPS)
-- Phân loại combo theo nhu cầu và đối tượng khách hàng (Không thêm đường, Năng động, Eat Clean...)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `combo_groups` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL UNIQUE COMMENT 'Mã nhóm: khong-them-duong, nang-dong, eat-clean, tiet-kiem...',
    `name_vi` VARCHAR(100) NOT NULL COMMENT 'Tên nhóm tiếng Việt',
    `name_en` VARCHAR(100) DEFAULT NULL COMMENT 'Tên nhóm tiếng Anh',
    `description` VARCHAR(255) DEFAULT NULL COMMENT 'Mô tả ngắn nhóm combo',
    `display_order` INT NOT NULL DEFAULT 0 COMMENT 'Thứ tự hiển thị',
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Trạng thái hoạt động',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_combo_groups_code` (`code`),
    INDEX `idx_combo_groups_active` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Nhóm đối tượng / nhu cầu của Combo';

-- ============================================================================
-- 13. BẢNG COMBO CHÍNH (COMBOS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `combos` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(50) NOT NULL UNIQUE COMMENT 'Mã combo: combo-nguyen-vi, combo-nang-dong...',
    `name_vi` VARCHAR(150) NOT NULL COMMENT 'Tên combo tiếng Việt',
    `name_en` VARCHAR(150) DEFAULT NULL COMMENT 'Tên combo tiếng Anh',
    `desc_vi` TEXT DEFAULT NULL COMMENT 'Mô tả combo tiếng Việt',
    `desc_en` TEXT DEFAULT NULL COMMENT 'Mô tả combo tiếng Anh',
    `combo_price` DECIMAL(12, 2) NOT NULL COMMENT 'Giá bán combo ưu đãi',
    `reference_retail_price` DECIMAL(12, 2) NOT NULL COMMENT 'Tổng giá bán lẻ tham chiếu từ các sản phẩm thành phần',
    `image_url` VARCHAR(255) NOT NULL COMMENT 'Ảnh đại diện combo',
    `sub_image_url` VARCHAR(255) DEFAULT NULL COMMENT 'Ảnh món thứ hai (nếu có)',
    `display_order` INT NOT NULL DEFAULT 0 COMMENT 'Thứ tự hiển thị',
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Kích hoạt / Ẩn combo',
    `is_featured` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Đánh dấu combo nổi bật',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_combos_code` (`code`),
    INDEX `idx_combos_active` (`is_active`, `display_order`),
    INDEX `idx_combos_featured` (`is_featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh mục các gói Combo Rêve';

-- ============================================================================
-- 14. BẢNG LIÊN KẾT NHÓM COMBO (COMBO_GROUP_MAPPING) - Quan hệ N-N
-- ============================================================================
CREATE TABLE IF NOT EXISTS `combo_group_mapping` (
    `combo_id` BIGINT NOT NULL,
    `group_id` BIGINT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`combo_id`, `group_id`),
    CONSTRAINT `fk_cgm_combo` FOREIGN KEY (`combo_id`) REFERENCES `combos` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_cgm_group` FOREIGN KEY (`group_id`) REFERENCES `combo_groups` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Quan hệ Nhiều - Nhiều giữa Combo và Nhóm nhu cầu';

-- ============================================================================
-- 15. BẢNG SẢN PHẨM THÀNH PHẦN COMBO (COMBO_ITEMS)
-- Trỏ trực tiếp tới product_id để tránh trùng lặp dữ liệu sản phẩm
-- ============================================================================
CREATE TABLE IF NOT EXISTS `combo_items` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `combo_id` BIGINT NOT NULL,
    `product_id` BIGINT NOT NULL COMMENT 'FK tới bảng products',
    `default_size` VARCHAR(10) NOT NULL DEFAULT 'M' COMMENT 'Size mặc định: S, M, L hoặc standard',
    `quantity` INT NOT NULL DEFAULT 1 COMMENT 'Số lượng sản phẩm trong combo',
    `default_sugar` VARCHAR(20) DEFAULT '100%' COMMENT 'Mức đường mặc định (0%, 30%, 50%, 70%, 100%)',
    `default_ice` VARCHAR(20) DEFAULT '100%' COMMENT 'Mức đá mặc định (0%, 50%, 100%)',
    `allowed_sugar` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Cho phép khách tùy chỉnh đường',
    `allowed_ice` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Cho phép khách tùy chỉnh đá',
    `allowed_toppings` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Cho phép khách thêm topping',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    CONSTRAINT `fk_ci_combo` FOREIGN KEY (`combo_id`) REFERENCES `combos` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_ci_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Sản phẩm thành phần trong từng Combo';

-- Seed data: 9 Nhóm combo theo nhu cầu và đối tượng khách hàng
INSERT INTO `combo_groups` (`code`, `name_vi`, `name_en`, `description`, `display_order`, `is_active`) VALUES
('khong-them-duong', 'Không thêm đường', 'No Added Sugar', 'Combo đồ uống không thêm đường hoặc tùy chỉnh 0% đường, phù hợp lối sống lành mạnh', 1, 1),
('nang-dong', 'Năng động / Tập luyện', 'Active & Workout', 'Combo tiếp thêm năng lượng tự nhiên cho ngày bận rộn và vận động thể chất', 2, 1),
('eat-clean', 'Eat Clean', 'Eat Clean', 'Gợi ý kết hợp thanh nhẹ, tinh gọn vị giác cho lối sống cân bằng', 3, 1),
('tiet-kiem', 'Tiết kiệm', 'Best Value', 'Ưu đãi tiết kiệm hấp dẫn nhất khi gọi thức uống kèm bánh ngọt', 4, 1),
('bua-sang', 'Bữa sáng', 'Breakfast Deals', 'Khởi đầu ngày mới tỉnh táo với cà phê đậm đà và bánh nướng thơm lừng', 5, 1),
('tra-chieu', 'Trà chiều', 'Afternoon Tea', 'Thư thái cùng tách trà ủ lạnh dịu mát và bánh ngọt chuẩn vị Pháp', 6, 1),
('matcha-lovers', 'Matcha Lovers', 'Matcha Lovers', 'Bộ đôi dành riêng cho tín đồ Matcha Uji Nhật Bản nguyên bản', 7, 1),
('doi-ban', 'Đôi bạn', 'Duo Combos', 'Khẩu phần lý tưởng dành cho 2 người cùng sẻ chia hương vị', 8, 1),
('gia-dinh', 'Gia đình / Nhóm bạn', 'Family & Friends', 'Gói thức uống và bánh phong phú cho nhóm bạn từ 3-4 người', 9, 1);
