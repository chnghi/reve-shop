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
