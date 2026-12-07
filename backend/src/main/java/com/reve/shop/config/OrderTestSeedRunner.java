package com.reve.shop.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(prefix = "reve.seed", name = "test-orders", havingValue = "true")
public class OrderTestSeedRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(OrderTestSeedRunner.class);

    private final JdbcTemplate jdbc;

    public OrderTestSeedRunner(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private record SeedOrderSpec(
            String orderCode,
            String branchCode,
            String fulfillmentType,
            String customerName,
            String customerPhone,
            String address,
            String orderStatus,
            String paymentStatus,
            int hoursAgo,
            String note
    ) {}

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        DatabaseIdentityGuard.assertNotProtectedDatabase(
                jdbc.queryForObject("SELECT current_database()", String.class)
        );
        Integer existing = jdbc.queryForObject(
                "SELECT count(*) FROM orders WHERE order_code LIKE 'TEST-20261204-%'",
                Integer.class
        );
        if (existing != null && existing > 0) {
            return;
        }

        List<Map<String, Object>> skus = jdbc.queryForList(
                """
                SELECT ps.id AS sku_id, ps.sku_code, COALESCE(ps.size_code, ps.display_label, 'M') AS size_label,
                       p.id AS product_id, p.name AS product_name,
                       COALESCE((SELECT pbi.selling_price FROM price_book_items pbi WHERE pbi.product_sku_id = ps.id ORDER BY pbi.id ASC LIMIT 1), 49000) AS unit_price
                FROM product_skus ps
                JOIN products p ON p.id = ps.product_id
                WHERE ps.is_active = true
                ORDER BY ps.id
                LIMIT 4
                """
        );
        if (skus.isEmpty()) {
            log.warn("No active product SKUs found; skipping test order seed.");
            return;
        }

        Long channelId = jdbc.queryForObject("SELECT id FROM sales_channels ORDER BY id LIMIT 1", Long.class);
        if (channelId == null) {
            channelId = 1L;
        }

        List<SeedOrderSpec> specs = List.of(
                new SeedOrderSpec("TEST-20261204-0001", "HCM-01", "DELIVERY", "Nguyễn Minh Anh", "0901112233", "12 Nguyễn Huệ, Q.1, TP.HCM", "PENDING_CONFIRM", "UNPAID", 1, "Giao giờ hành chính, ít đá"),
                new SeedOrderSpec("TEST-20261204-0002", "HCM-02", "DELIVERY", "Trần Bảo Châu", "0902223344", "45 Lê Văn Sỹ, Q.3, TP.HCM", "PENDING_CONFIRM", "UNPAID", 2, "Thanh toán VietQR - chờ đối soát"),
                new SeedOrderSpec("TEST-20261204-0003", "HN-01", "DELIVERY", "Lê Hoàng Nam", "0913334455", "139 Xuân Thủy, Cầu Giấy, Hà Nội", "PENDING_CONFIRM", "UNPAID", 3, "Gọi trước khi giao"),
                new SeedOrderSpec("TEST-20261204-0004", "HN-01", "TAKEAWAY", "Phạm Thu Hà", "0914445566", "Nhận tại quầy Rêve Xuân Thủy", "CONFIRMED", "PAID", 4, "70% đường"),
                new SeedOrderSpec("TEST-20261204-0005", "HN-02", "DELIVERY", "Đỗ Quang Huy", "0915556677", "88 Phố Huế, Hai Bà Trưng, Hà Nội", "PREPARING", "PAID", 5, "Đóng gói riêng từng ly"),
                new SeedOrderSpec("TEST-20261204-0006", "HCM-03", "DELIVERY", "Võ Khánh Linh", "0906667788", "220 Phan Xích Long, Phú Nhuận, TP.HCM", "SHIPPING", "UNPAID", 6, "Thu tiền mặt COD khi giao"),
                new SeedOrderSpec("TEST-20261204-0007", "DN-01", "DELIVERY", "Hoàng Tuấn Kiệt", "0937778899", "56 Bạch Đằng, Hải Châu, Đà Nẵng", "SHIPPING", "PAID", 7, "Shipper đang giao"),
                new SeedOrderSpec("TEST-20261204-0008", "DN-01", "DINE_IN", "Ngô Thanh Thảo", "0938889900", "Tại bàn - Rêve Bạch Đằng", "COMPLETED", "PAID", 12, "Đơn hoàn tất"),
                new SeedOrderSpec("TEST-20261204-0009", "HCM-01", "DELIVERY", "Bùi Quốc Việt", "0909990011", "78 Hai Bà Trưng, Q.1, TP.HCM", "CANCELLED", "UNPAID", 18, "Khách đổi ý không đặt nữa"),
                new SeedOrderSpec("TEST-20261204-0010", "HN-01", "DELIVERY", "Vũ Ngọc Mai", "0910001122", "25 Trần Duy Hưng, Cầu Giấy, Hà Nội", "CANCELLED", "REFUNDED", 24, "Hết món theo yêu cầu, đã hoàn tiền")
        );

        int inserted = 0;
        for (int i = 0; i < specs.size(); i++) {
            SeedOrderSpec spec = specs.get(i);
            List<Map<String, Object>> branchRows = jdbc.queryForList(
                    "SELECT id, market_id, province_code, ward_code, ward_name_snapshot, province_name_snapshot FROM branches WHERE code = ? LIMIT 1",
                    spec.branchCode()
            );
            if (branchRows.isEmpty()) continue;

            Map<String, Object> branch = branchRows.get(0);
            long branchId = ((Number) branch.get("id")).longValue();
            long marketId = ((Number) branch.get("market_id")).longValue();

            Map<String, Object> sku = skus.get(i % skus.size());
            long productId = ((Number) sku.get("product_id")).longValue();
            long skuId = ((Number) sku.get("sku_id")).longValue();
            String productName = String.valueOf(sku.get("product_name"));
            String skuCode = String.valueOf(sku.get("sku_code"));
            String sizeLabel = sku.get("size_label") != null ? String.valueOf(sku.get("size_label")) : "M";
            BigDecimal unitPrice = new BigDecimal(String.valueOf(sku.get("unit_price")));
            int qty = (i % 2) + 1;
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(qty));
            BigDecimal shippingFee = "DELIVERY".equals(spec.fulfillmentType()) ? new BigDecimal("15000") : BigDecimal.ZERO;
            BigDecimal total = subtotal.add(shippingFee);
            BigDecimal paidAmount = "PAID".equals(spec.paymentStatus()) ? total : BigDecimal.ZERO;
            BigDecimal refundedAmount = "REFUNDED".equals(spec.paymentStatus()) ? total : BigDecimal.ZERO;
            Timestamp createdAt = Timestamp.from(Instant.now().minus(spec.hoursAgo(), ChronoUnit.HOURS));

            Long orderId = jdbc.queryForObject(
                    """
                    INSERT INTO orders (
                        order_code, branch_id, market_id, channel_id, fulfillment_type,
                        customer_name_snapshot, customer_phone_snapshot,
                        shipping_province_code, shipping_ward_code, shipping_street_address,
                        shipping_ward_name_snapshot, shipping_province_name_snapshot,
                        order_status, payment_status, inventory_status,
                        subtotal_amount, shipping_fee, discount_amount, tax_rate, tax_amount, pre_tax_amount,
                        total_amount, paid_amount, refunded_amount, returned_amount, total_cogs_amount,
                        order_note, cancel_reason, is_simulated, created_at, updated_at
                    ) VALUES (
                        ?, ?, ?, ?, ?,
                        ?, ?,
                        ?, ?, ?,
                        ?, ?,
                        ?, ?, 'RESERVED',
                        ?, ?, 0, 0.08, ROUND(? * 0.08 / 1.08, 2), ? - ROUND(? * 0.08 / 1.08, 2),
                        ?, ?, ?, 0, 0,
                        ?, ?, false, ?, ?
                    ) RETURNING id
                    """,
                    Long.class,
                    spec.orderCode(), branchId, marketId, channelId, spec.fulfillmentType(),
                    spec.customerName(), spec.customerPhone(),
                    "DELIVERY".equals(spec.fulfillmentType()) ? branch.get("province_code") : null,
                    "DELIVERY".equals(spec.fulfillmentType()) ? branch.get("ward_code") : null,
                    "DELIVERY".equals(spec.fulfillmentType()) ? spec.address() : null,
                    "DELIVERY".equals(spec.fulfillmentType()) ? branch.get("ward_name_snapshot") : null,
                    "DELIVERY".equals(spec.fulfillmentType()) ? branch.get("province_name_snapshot") : null,
                    spec.orderStatus(), spec.paymentStatus(),
                    subtotal, shippingFee, total, total, total,
                    total, paidAmount, refundedAmount,
                    spec.note(), "CANCELLED".equals(spec.orderStatus()) ? spec.note() : null, createdAt, createdAt
            );

            if (orderId != null) {
                jdbc.update(
                        """
                        INSERT INTO order_items (
                            order_id, line_type, product_id, product_sku_id,
                            product_name_snapshot, sku_code_snapshot, variant_label_snapshot,
                            sugar_level, ice_level, serving_temp,
                            quantity, returned_quantity, catalog_unit_price, unit_price,
                            unit_cost_snapshot, cost_source, allocated_order_discount,
                            tax_rate, tax_amount, total_price, returned_amount, total_cogs, note
                        ) VALUES (
                            ?, 'SINGLE', ?, ?,
                            ?, ?, ?,
                            '70%', '100%', 'ICE',
                            ?, 0, ?, ?,
                            0, 'ACTUAL_MOVING_AVG', 0,
                            0.08, 0, ?, 0, 0, ?
                        )
                        """,
                        orderId, productId, skuId,
                        productName, skuCode, sizeLabel,
                        qty, unitPrice, unitPrice, subtotal, spec.note()
                );

                jdbc.update(
                        """
                        INSERT INTO order_status_history (order_id, from_status, to_status, reason, changed_at)
                        VALUES (?, NULL, ?, ?, ?)
                        """,
                        orderId, spec.orderStatus(), "Đơn dữ liệu kiểm thử nghiệp vụ (" + spec.orderStatus() + ")", createdAt
                );
                inserted++;
            }
        }
        log.info("Seeded {} test orders (TEST-20261204-*) across all statuses and markets.", inserted);
    }
}
