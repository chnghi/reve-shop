package com.reve.shop.controller.storefront;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.security.UserPrincipal;
import com.reve.shop.service.OrderInventoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@RequestMapping("/api/v1/orders")
public class StorefrontOrderController {

    private final JdbcTemplate jdbc;
    private final OrderInventoryService orderInventoryService;

    public StorefrontOrderController(JdbcTemplate jdbc, OrderInventoryService orderInventoryService) {
        this.jdbc = jdbc;
        this.orderInventoryService = orderInventoryService;
    }

    public record OrderItemInput(
            Long productId,
            Long productSkuId,
            Long comboId,
            @NotNull @Min(1) Integer quantity,
            String sugar,
            String ice,
            String temp,
            String note,
            List<String> toppingIds
    ) {}

    public record CreateOrderRequest(
            @NotNull Long branchId,
            String channelCode,
            String fulfillmentType,
            String customerName,
            String customerPhone,
            String customerEmail,
            String shippingAddress,
            String voucherCode,
            Integer redeemPoints,
            String paymentMethod,
            String orderNote,
            @NotEmpty List<@Valid OrderItemInput> items
    ) {}

    private record ResolvedLine(
            String lineType,
            Long productId,
            Long productSkuId,
            Long comboId,
            Long priceBookId,
            Long flashSaleItemId,
            String productName,
            String skuCode,
            String variantLabel,
            String sugar,
            String ice,
            String temp,
            int quantity,
            BigDecimal catalogUnitPrice,
            BigDecimal unitPrice,
            BigDecimal unitCost,
            BigDecimal lineSubtotal,
            String note,
            List<ResolvedTopping> toppings,
            List<ResolvedComboComponent> components
    ) {}

    private record ResolvedTopping(
            String toppingId,
            Long priceBookId,
            String name,
            BigDecimal unitPrice,
            BigDecimal unitCost
    ) {}

    private record ResolvedComboComponent(
            Long productId,
            Long productSkuId,
            String productName,
            String skuCode,
            String variantLabel,
            String sugar,
            String ice,
            int quantity,
            BigDecimal catalogUnitPrice,
            BigDecimal unitPrice,
            BigDecimal unitCost
    ) {}

    @PostMapping
    @Transactional
    public ApiResponse<Map<String, Object>> createOrder(@Valid @RequestBody CreateOrderRequest req) {
        List<Map<String, Object>> branches = jdbc.queryForList(
                "SELECT id, market_id, code, name, province_code, ward_code, ward_name_snapshot, province_name_snapshot FROM branches WHERE id = ? AND status = 'ACTIVE'",
                req.branchId()
        );
        if (branches.isEmpty()) {
            throw ApiException.badRequest("Chi nhánh không tồn tại hoặc đã ngừng hoạt động.");
        }
        Map<String, Object> branch = branches.get(0);
        Long marketId = ((Number) branch.get("market_id")).longValue();

        String requestedChannel = (req.channelCode() == null || req.channelCode().isBlank()) ? "ONLINE_WEB" : req.channelCode().trim().toUpperCase();
        List<Long> channelIds = jdbc.queryForList(
                "SELECT id FROM sales_channels WHERE code = ? AND is_active = true LIMIT 1",
                Long.class, requestedChannel
        );
        if (channelIds.isEmpty()) {
            channelIds = jdbc.queryForList(
                    "SELECT id FROM sales_channels WHERE is_active = true ORDER BY CASE WHEN code = 'ONLINE_WEB' THEN 0 ELSE 1 END, id LIMIT 1",
                    Long.class
            );
        }
        if (channelIds.isEmpty()) {
            throw ApiException.badRequest("Không tìm thấy kênh bán hàng hợp lệ.");
        }
        Long channelId = channelIds.get(0);

        Long customerId = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up && up.getCustomerId() != null) {
            customerId = up.getCustomerId();
        }

        String fulfillment = req.fulfillmentType() == null || req.fulfillmentType().isBlank()
                ? "DELIVERY" : req.fulfillmentType().trim().toUpperCase();
        if ("DELIVERY".equals(fulfillment) && (req.shippingAddress() == null || req.shippingAddress().isBlank())) {
            throw ApiException.badRequest("Vui lòng nhập địa chỉ giao hàng.");
        }

        List<ResolvedLine> resolvedLines = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (OrderItemInput input : req.items()) {
            ResolvedLine line = resolveOrderLine(input, marketId, req.branchId(), channelId);
            resolvedLines.add(line);
            subtotal = subtotal.add(line.lineSubtotal());
        }

        BigDecimal shippingFee = "DELIVERY".equals(fulfillment) ? new BigDecimal("15000.00") : BigDecimal.ZERO;

        // Voucher validation & discount calculation
        String appliedVoucherCode = null;
        String voucherAppliesTo = "SUBTOTAL";
        BigDecimal voucherDiscount = BigDecimal.ZERO;
        if (req.voucherCode() != null && !req.voucherCode().isBlank()) {
            List<Map<String, Object>> vouchers = jdbc.queryForList(
                    """
                    SELECT code, discount_type, discount_value, min_order_value, max_discount,
                           usage_limit, used_count, per_customer_limit, is_active, start_date, end_date
                    FROM vouchers
                    WHERE UPPER(code) = UPPER(?) AND is_active = true
                      AND CURRENT_TIMESTAMP BETWEEN start_date AND end_date
                    FOR UPDATE
                    """,
                    req.voucherCode().trim()
            );
            if (vouchers.isEmpty()) {
                throw ApiException.badRequest("Mã voucher không hợp lệ hoặc đã hết hạn.");
            }
            Map<String, Object> v = vouchers.get(0);
            appliedVoucherCode = String.valueOf(v.get("code"));
            int usageLimit = ((Number) v.get("usage_limit")).intValue();
            int usedCount = ((Number) v.get("used_count")).intValue();
            if (usedCount >= usageLimit) {
                throw ApiException.badRequest("Mã voucher đã hết lượt sử dụng.");
            }
            BigDecimal minOrder = v.get("min_order_value") == null ? BigDecimal.ZERO : new BigDecimal(String.valueOf(v.get("min_order_value")));
            if (subtotal.compareTo(minOrder) < 0) {
                throw ApiException.badRequest("Đơn hàng chưa đạt giá trị tối thiểu để áp dụng voucher.");
            }
            if (v.get("per_customer_limit") != null && (customerId != null || (req.customerPhone() != null && !req.customerPhone().isBlank()))) {
                int perLimit = ((Number) v.get("per_customer_limit")).intValue();
                Integer usedByCustomer = jdbc.queryForObject(
                        """
                        SELECT count(*) FROM voucher_usages
                        WHERE voucher_code = ? AND status <> 'RELEASED'
                          AND ((?::bigint IS NOT NULL AND customer_id = ?) OR (? <> '' AND customer_phone_snapshot = ?))
                        """,
                        Integer.class,
                        appliedVoucherCode, customerId, customerId,
                        req.customerPhone() == null ? "" : req.customerPhone().trim(),
                        req.customerPhone() == null ? "" : req.customerPhone().trim()
                );
                if (usedByCustomer != null && usedByCustomer >= perLimit) {
                    throw ApiException.badRequest("Bạn đã vượt quá giới hạn sử dụng voucher này.");
                }
            }

            String dtype = String.valueOf(v.get("discount_type")).toUpperCase();
            BigDecimal dval = new BigDecimal(String.valueOf(v.get("discount_value")));
            if ("FREESHIP".equals(dtype)) {
                voucherAppliesTo = "SHIPPING_FEE";
                voucherDiscount = shippingFee.min(dval.compareTo(BigDecimal.ZERO) > 0 ? dval : shippingFee);
            } else if ("PERCENT".equals(dtype) || "PERCENTAGE".equals(dtype)) {
                voucherDiscount = subtotal.multiply(dval).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                if (v.get("max_discount") != null) {
                    BigDecimal maxD = new BigDecimal(String.valueOf(v.get("max_discount")));
                    if (voucherDiscount.compareTo(maxD) > 0) {
                        voucherDiscount = maxD;
                    }
                }
                voucherDiscount = voucherDiscount.min(subtotal);
            } else {
                voucherDiscount = dval.min(subtotal);
            }
        }

        // Loyalty points redemption (1 point = 100 VND)
        int redeemPoints = req.redeemPoints() != null && req.redeemPoints() > 0 ? req.redeemPoints() : 0;
        BigDecimal pointsDiscount = BigDecimal.ZERO;
        if (redeemPoints > 0) {
            if (customerId == null) {
                throw ApiException.badRequest("Cần đăng nhập để sử dụng điểm thưởng.");
            }
            Integer currentPoints = jdbc.queryForObject(
                    "SELECT current_points FROM customers WHERE id = ? FOR UPDATE",
                    Integer.class, customerId
            );
            if (currentPoints == null || currentPoints < redeemPoints) {
                throw ApiException.badRequest("Số điểm tích lũy không đủ.");
            }
            BigDecimal maxRedeemable = subtotal.subtract("SUBTOTAL".equals(voucherAppliesTo) ? voucherDiscount : BigDecimal.ZERO).max(BigDecimal.ZERO);
            pointsDiscount = BigDecimal.valueOf(redeemPoints).multiply(BigDecimal.valueOf(100)).min(maxRedeemable);
        }

        BigDecimal subtotalDiscount = ("SUBTOTAL".equals(voucherAppliesTo) ? voucherDiscount : BigDecimal.ZERO).add(pointsDiscount);
        BigDecimal totalDiscount = voucherDiscount.add(pointsDiscount);
        BigDecimal taxableBase = subtotal.subtract(subtotalDiscount).max(BigDecimal.ZERO);
        BigDecimal taxRate = new BigDecimal("0.0800");
        BigDecimal preTax = taxableBase.divide(BigDecimal.ONE.add(taxRate), 2, RoundingMode.HALF_UP);
        BigDecimal taxAmount = taxableBase.subtract(preTax);
        BigDecimal effectiveShipping = shippingFee.subtract("SHIPPING_FEE".equals(voucherAppliesTo) ? voucherDiscount : BigDecimal.ZERO).max(BigDecimal.ZERO);
        BigDecimal totalAmount = taxableBase.add(effectiveShipping);

        String payMethod = normalizePaymentMethod(req.paymentMethod());
        String orderCode = "ORD-" + System.currentTimeMillis();

        Long orderId = jdbc.queryForObject(
                """
                INSERT INTO orders (
                    order_code, branch_id, market_id, channel_id, fulfillment_type, customer_id,
                    customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot,
                    shipping_province_code, shipping_ward_code, shipping_street_address,
                    shipping_ward_name_snapshot, shipping_province_name_snapshot,
                    order_status, payment_status, inventory_status,
                    subtotal_amount, shipping_fee, discount_amount, tax_rate, tax_amount,
                    pre_tax_amount, total_amount, paid_amount, refunded_amount, returned_amount,
                    total_cogs_amount, order_note, is_simulated
                ) VALUES (
                    ?, ?, ?, ?, ?, ?,
                    ?, ?, ?,
                    ?, ?, ?,
                    ?, ?,
                    'PENDING_CONFIRM', 'UNPAID', 'RESERVED',
                    ?, ?, ?, ?, ?,
                    ?, ?, 0, 0, 0,
                    0, ?, false
                ) RETURNING id
                """,
                Long.class,
                orderCode, req.branchId(), marketId, channelId, fulfillment, customerId,
                req.customerName(), req.customerPhone(), req.customerEmail(),
                "DELIVERY".equals(fulfillment) ? branch.get("province_code") : null,
                "DELIVERY".equals(fulfillment) ? branch.get("ward_code") : null,
                "DELIVERY".equals(fulfillment) ? req.shippingAddress() : null,
                "DELIVERY".equals(fulfillment) ? branch.get("ward_name_snapshot") : null,
                "DELIVERY".equals(fulfillment) ? branch.get("province_name_snapshot") : null,
                subtotal, shippingFee, totalDiscount, taxRate, taxAmount,
                preTax, totalAmount, req.orderNote()
        );

        // Insert order_items, combo components, toppings, and reserve BOM inventory
        BigDecimal totalEstimatedCogs = BigDecimal.ZERO;
        BigDecimal allocatedRemaining = subtotalDiscount;
        for (int idx = 0; idx < resolvedLines.size(); idx++) {
            ResolvedLine line = resolvedLines.get(idx);
            BigDecimal allocated = BigDecimal.ZERO;
            if (subtotal.compareTo(BigDecimal.ZERO) > 0 && subtotalDiscount.compareTo(BigDecimal.ZERO) > 0) {
                allocated = (idx == resolvedLines.size() - 1)
                        ? allocatedRemaining
                        : subtotalDiscount.multiply(line.lineSubtotal()).divide(subtotal, 2, RoundingMode.HALF_UP).min(allocatedRemaining);
                allocatedRemaining = allocatedRemaining.subtract(allocated);
            }

            BigDecimal lineNet = line.lineSubtotal().subtract(allocated).max(BigDecimal.ZERO);
            BigDecimal linePreTax = lineNet.divide(BigDecimal.ONE.add(taxRate), 2, RoundingMode.HALF_UP);
            BigDecimal lineTax = lineNet.subtract(linePreTax);
            BigDecimal lineCogs = line.unitCost().multiply(BigDecimal.valueOf(line.quantity())).setScale(2, RoundingMode.HALF_UP);
            totalEstimatedCogs = totalEstimatedCogs.add(lineCogs);

            Long parentItemId = jdbc.queryForObject(
                    """
                    INSERT INTO order_items (
                        order_id, parent_order_item_id, line_type, product_id, product_sku_id, combo_id,
                        applied_price_book_id, flash_sale_item_id, product_name_snapshot, sku_code_snapshot,
                        variant_label_snapshot, sugar_level, ice_level, serving_temp,
                        quantity, returned_quantity, catalog_unit_price, unit_price, unit_cost_snapshot,
                        cost_source, allocated_order_discount, tax_rate, tax_amount, total_price,
                        returned_amount, total_cogs, note
                    ) VALUES (
                        ?, NULL, ?, ?, ?, ?,
                        ?, ?, ?, ?,
                        ?, ?, ?, ?,
                        ?, 0, ?, ?, ?,
                        'ACTUAL_MOVING_AVG', ?, ?, ?, ?,
                        0, ?, ?
                    ) RETURNING id
                    """,
                    Long.class,
                    orderId, line.lineType(), line.productId(), line.productSkuId(), line.comboId(),
                    line.priceBookId(), line.flashSaleItemId(), line.productName(), line.skuCode(),
                    line.variantLabel(), line.sugar(), line.ice(), line.temp(),
                    line.quantity(), line.catalogUnitPrice(), line.unitPrice(), line.unitCost(),
                    allocated, taxRate, lineTax, line.lineSubtotal(),
                    lineCogs, line.note()
            );

            if ("SINGLE".equals(line.lineType())) {
                orderInventoryService.reserveForSku(req.branchId(), orderId, parentItemId, line.productSkuId(), line.quantity());
                for (ResolvedTopping tp : line.toppings()) {
                    BigDecimal tpTotal = tp.unitPrice().multiply(BigDecimal.valueOf(line.quantity()));
                    BigDecimal tpCogs = tp.unitCost().multiply(BigDecimal.valueOf(line.quantity()));
                    totalEstimatedCogs = totalEstimatedCogs.add(tpCogs);
                    jdbc.update(
                            """
                            INSERT INTO order_item_toppings (
                                order_item_id, topping_id, applied_price_book_id, topping_name_snapshot,
                                quantity, unit_price, unit_cost_snapshot, cost_source, tax_rate, tax_amount, total_price, total_cogs
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTUAL_MOVING_AVG', ?, 0, ?, ?)
                            """,
                            parentItemId, tp.toppingId(), tp.priceBookId(), tp.name(),
                            line.quantity(), tp.unitPrice(), tp.unitCost(), taxRate, tpTotal, tpCogs
                    );
                    orderInventoryService.reserveForTopping(req.branchId(), orderId, parentItemId, tp.toppingId(), line.quantity());
                }
            } else if ("COMBO".equals(line.lineType())) {
                for (ResolvedComboComponent comp : line.components()) {
                    BigDecimal compCogs = comp.unitCost().multiply(BigDecimal.valueOf(comp.quantity())).setScale(2, RoundingMode.HALF_UP);
                    totalEstimatedCogs = totalEstimatedCogs.add(compCogs);
                    Long compItemId = jdbc.queryForObject(
                            """
                            INSERT INTO order_items (
                                order_id, parent_order_item_id, line_type, product_id, product_sku_id, combo_id,
                                applied_price_book_id, flash_sale_item_id, product_name_snapshot, sku_code_snapshot,
                                variant_label_snapshot, sugar_level, ice_level, serving_temp,
                                quantity, returned_quantity, catalog_unit_price, unit_price, unit_cost_snapshot,
                                cost_source, allocated_order_discount, tax_rate, tax_amount, total_price,
                                returned_amount, total_cogs, note
                            ) VALUES (
                                ?, ?, 'COMBO_COMPONENT', ?, ?, ?,
                                NULL, NULL, ?, ?,
                                ?, ?, ?, 'ICE',
                                ?, 0, ?, ?, ?,
                                'ACTUAL_MOVING_AVG', 0, ?, 0, 0,
                                0, ?, NULL
                            ) RETURNING id
                            """,
                            Long.class,
                            orderId, parentItemId, comp.productId(), comp.productSkuId(), line.comboId(),
                            comp.productName(), comp.skuCode(),
                            comp.variantLabel(), comp.sugar(), comp.ice(),
                            comp.quantity(), comp.catalogUnitPrice(), comp.unitPrice(), comp.unitCost(),
                            taxRate, compCogs
                    );
                    orderInventoryService.reserveForSku(req.branchId(), orderId, compItemId, comp.productSkuId(), comp.quantity());
                }
            }
        }

        jdbc.update("UPDATE orders SET total_cogs_amount = ? WHERE id = ?", totalEstimatedCogs, orderId);

        // Voucher usage & order_discounts
        if (appliedVoucherCode != null) {
            jdbc.update("UPDATE vouchers SET used_count = used_count + 1 WHERE code = ?", appliedVoucherCode);
            Long usageId = jdbc.queryForObject(
                    """
                    INSERT INTO voucher_usages (voucher_code, order_id, customer_id, customer_phone_snapshot, status, reserved_discount_amount)
                    VALUES (?, ?, ?, ?, 'RESERVED', ?) RETURNING id
                    """,
                    Long.class, appliedVoucherCode, orderId, customerId, req.customerPhone(), voucherDiscount
            );
            jdbc.update(
                    """
                    INSERT INTO order_discounts (order_id, customer_id, discount_source, applies_to, voucher_code, voucher_usage_id, discount_amount, status)
                    VALUES (?, ?, 'VOUCHER', ?, ?, ?, ?, 'APPLIED')
                    """,
                    orderId, customerId, voucherAppliesTo, appliedVoucherCode, usageId, voucherDiscount
            );
        }

        // Points redemption transaction & discount
        if (redeemPoints > 0 && pointsDiscount.compareTo(BigDecimal.ZERO) > 0 && customerId != null) {
            Integer prevPoints = jdbc.queryForObject("SELECT current_points FROM customers WHERE id = ?", Integer.class, customerId);
            int balanceAfter = Math.max(0, (prevPoints == null ? 0 : prevPoints) - redeemPoints);
            jdbc.update("UPDATE customers SET current_points = ? WHERE id = ?", balanceAfter, customerId);
            Long ptTxnId = jdbc.queryForObject(
                    """
                    INSERT INTO point_transactions (customer_id, txn_type, points_delta, balance_after, order_id, note, is_simulated)
                    VALUES (?, 'REDEEM_DISCOUNT', ?, ?, ?, ?, false) RETURNING id
                    """,
                    Long.class, customerId, -redeemPoints, balanceAfter, orderId, "Đổi điểm giảm giá đơn " + orderCode
            );
            jdbc.update(
                    """
                    INSERT INTO order_discounts (order_id, customer_id, discount_source, applies_to, point_transaction_id, discount_amount, status)
                    VALUES (?, ?, 'LOYALTY_POINTS', 'SUBTOTAL', ?, ?, 'APPLIED')
                    """,
                    orderId, customerId, ptTxnId, pointsDiscount
            );
        }

        // Order payment intent
        jdbc.update(
                """
                INSERT INTO order_payments (payment_code, order_id, payment_type, payment_method, amount, status, note, is_simulated)
                VALUES (?, ?, 'PAYMENT', ?, ?, 'PENDING', ?, false)
                """,
                "PAY-" + orderCode, orderId, payMethod, totalAmount, "Khởi tạo thanh toán " + payMethod
        );

        // Order status history
        jdbc.update(
                """
                INSERT INTO order_status_history (order_id, from_status, to_status, reason)
                VALUES (?, NULL, 'PENDING_CONFIRM', 'Khách hàng đặt hàng')
                """,
                orderId
        );

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", orderId);
        data.put("orderCode", orderCode);
        data.put("channelCode", requestedChannel);
        data.put("orderStatus", "PENDING_CONFIRM");
        data.put("paymentStatus", "UNPAID");
        data.put("paymentMethod", payMethod);
        data.put("inventoryStatus", "RESERVED");
        data.put("subtotal", subtotal);
        data.put("shippingFee", shippingFee);
        data.put("discount", totalDiscount);
        data.put("taxAmount", taxAmount);
        data.put("totalAmount", totalAmount);
        return ApiResponse.created(data);
    }

    private ResolvedLine resolveOrderLine(OrderItemInput input, Long marketId, Long branchId, Long channelId) {
        if (input.comboId() != null) {
            List<Map<String, Object>> combos = jdbc.queryForList(
                    "SELECT id, code, name_vi, default_combo_price, is_active FROM combos WHERE id = ? AND is_active = true",
                    input.comboId()
            );
            if (combos.isEmpty()) {
                throw ApiException.badRequest("Combo không tồn tại hoặc đã ngừng bán #" + input.comboId());
            }
            Map<String, Object> combo = combos.get(0);
            BigDecimal comboPrice = new BigDecimal(String.valueOf(combo.get("default_combo_price")));
            List<Map<String, Object>> compRows = jdbc.queryForList(
                    """
                    SELECT ci.product_sku_id, ci.quantity, ci.default_sugar, ci.default_ice,
                           ps.sku_code, COALESCE(ps.size_code, ps.display_label, 'M') AS variant_label,
                           p.id AS product_id, p.name AS product_name
                    FROM combo_items ci
                    JOIN product_skus ps ON ps.id = ci.product_sku_id
                    JOIN products p ON p.id = ps.product_id
                    WHERE ci.combo_id = ?
                    """,
                    input.comboId()
            );
            List<ResolvedComboComponent> comps = new ArrayList<>();
            for (Map<String, Object> cr : compRows) {
                Long compSkuId = ((Number) cr.get("product_sku_id")).longValue();
                int compQty = ((Number) cr.get("quantity")).intValue() * input.quantity();
                BigDecimal unitCost = orderInventoryService.computeEstimatedSkuCost(branchId, compSkuId);
                comps.add(new ResolvedComboComponent(
                        ((Number) cr.get("product_id")).longValue(),
                        compSkuId,
                        String.valueOf(cr.get("product_name")),
                        String.valueOf(cr.get("sku_code")),
                        String.valueOf(cr.get("variant_label")),
                        cr.get("default_sugar") == null ? "100%" : String.valueOf(cr.get("default_sugar")),
                        cr.get("default_ice") == null ? "100%" : String.valueOf(cr.get("default_ice")),
                        compQty,
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        unitCost
                ));
            }
            BigDecimal lineSub = comboPrice.multiply(BigDecimal.valueOf(input.quantity()));
            return new ResolvedLine(
                    "COMBO", null, null, input.comboId(), null, null,
                    String.valueOf(combo.get("name_vi")), String.valueOf(combo.get("code")), "Combo",
                    input.sugar(), input.ice(), input.temp(),
                    input.quantity(), comboPrice, comboPrice, BigDecimal.ZERO, lineSub, input.note(),
                    List.of(), comps
            );
        }

        // Single SKU
        Long skuId = input.productSkuId();
        if (skuId == null && input.productId() != null) {
            List<Long> defaultSku = jdbc.queryForList(
                    "SELECT id FROM product_skus WHERE product_id = ? AND is_active = true ORDER BY is_default DESC, id ASC LIMIT 1",
                    Long.class, input.productId()
            );
            if (!defaultSku.isEmpty()) skuId = defaultSku.get(0);
        }
        if (skuId == null) {
            throw ApiException.badRequest("Thiếu thông tin sản phẩm/SKU hoặc combo.");
        }

        List<Map<String, Object>> skuRows = jdbc.queryForList(
                """
                SELECT ps.id AS sku_id, ps.sku_code, COALESCE(ps.size_code, ps.display_label, 'M') AS variant_label,
                       p.id AS product_id, p.name AS product_name, p.status AS product_status
                FROM product_skus ps
                JOIN products p ON p.id = ps.product_id
                WHERE ps.id = ? AND ps.is_active = true
                """,
                skuId
        );
        if (skuRows.isEmpty() || !"ACTIVE".equalsIgnoreCase(String.valueOf(skuRows.get(0).get("product_status")))) {
            throw ApiException.badRequest("Sản phẩm hoặc SKU không khả dụng #" + skuId);
        }
        Map<String, Object> sku = skuRows.get(0);
        Long productId = ((Number) sku.get("product_id")).longValue();

        // Price book lookup (market & channel aware)
        List<Map<String, Object>> priceRows = jdbc.queryForList(
                """
                SELECT pbi.price_book_id, pbi.selling_price
                FROM price_book_items pbi
                JOIN price_books pb ON pb.id = pbi.price_book_id
                WHERE pbi.product_sku_id = ? AND pb.is_active = true
                  AND (pb.market_id IS NULL OR pb.market_id = ?)
                  AND (pb.channel_id IS NULL OR pb.channel_id = ?)
                ORDER BY pb.priority DESC, pbi.id ASC
                LIMIT 1
                """,
                skuId, marketId, channelId
        );
        Long priceBookId = priceRows.isEmpty() ? null : ((Number) priceRows.get(0).get("price_book_id")).longValue();
        BigDecimal catalogPrice = priceRows.isEmpty() ? BigDecimal.ZERO : new BigDecimal(String.valueOf(priceRows.get(0).get("selling_price")));
        BigDecimal finalUnitPrice = catalogPrice;

        // Flash sale check
        Long flashSaleItemId = null;
        List<Map<String, Object>> fsRows = jdbc.queryForList(
                """
                SELECT fsi.id, fsi.sale_price, fsi.stock_quota, fsi.used_quota, fsi.max_qty_per_order
                FROM flash_sale_items fsi
                JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
                WHERE fsi.product_sku_id = ? AND fs.is_active = true
                  AND CURRENT_TIMESTAMP BETWEEN fs.start_time AND fs.end_time
                  AND (fs.market_id IS NULL OR fs.market_id = ?)
                  AND (fs.branch_id IS NULL OR fs.branch_id = ?)
                  AND (fs.channel_id IS NULL OR fs.channel_id = ?)
                ORDER BY fsi.sale_price ASC LIMIT 1
                FOR UPDATE OF fsi
                """,
                skuId, marketId, branchId, channelId
        );
        if (!fsRows.isEmpty()) {
            Map<String, Object> fs = fsRows.get(0);
            Integer maxPerOrder = fs.get("max_qty_per_order") == null ? null : ((Number) fs.get("max_qty_per_order")).intValue();
            Integer quota = fs.get("stock_quota") == null ? null : ((Number) fs.get("stock_quota")).intValue();
            int used = ((Number) fs.get("used_quota")).intValue();
            if ((maxPerOrder == null || input.quantity() <= maxPerOrder) && (quota == null || used + input.quantity() <= quota)) {
                flashSaleItemId = ((Number) fs.get("id")).longValue();
                finalUnitPrice = new BigDecimal(String.valueOf(fs.get("sale_price")));
                jdbc.update("UPDATE flash_sale_items SET used_quota = used_quota + ? WHERE id = ?", input.quantity(), flashSaleItemId);
            }
        }

        // Toppings
        List<ResolvedTopping> toppings = new ArrayList<>();
        BigDecimal toppingUnitSum = BigDecimal.ZERO;
        if (input.toppingIds() != null) {
            for (String tid : input.toppingIds()) {
                if (tid == null || tid.isBlank()) continue;
                List<Map<String, Object>> tRows = jdbc.queryForList(
                        """
                        SELECT t.id, t.name,
                               (SELECT pbi.price_book_id FROM price_book_items pbi JOIN price_books pb ON pb.id = pbi.price_book_id
                                WHERE pbi.topping_id = t.id AND pb.is_active = true
                                  AND (pb.market_id IS NULL OR pb.market_id = ?)
                                  AND (pb.channel_id IS NULL OR pb.channel_id = ?)
                                ORDER BY pb.priority DESC, pbi.id ASC LIMIT 1) AS price_book_id,
                               COALESCE((SELECT pbi.selling_price FROM price_book_items pbi JOIN price_books pb ON pb.id = pbi.price_book_id
                                         WHERE pbi.topping_id = t.id AND pb.is_active = true
                                           AND (pb.market_id IS NULL OR pb.market_id = ?)
                                           AND (pb.channel_id IS NULL OR pb.channel_id = ?)
                                         ORDER BY pb.priority DESC, pbi.id ASC LIMIT 1), 0) AS selling_price
                        FROM toppings t
                        WHERE t.id = ? AND t.is_active = true
                        """,
                        marketId, channelId, marketId, channelId, tid.trim()
                );
                if (tRows.isEmpty()) {
                    throw ApiException.badRequest("Topping không hợp lệ: " + tid);
                }
                Map<String, Object> tr = tRows.get(0);
                Long tpPbId = tr.get("price_book_id") == null ? null : ((Number) tr.get("price_book_id")).longValue();
                BigDecimal tpPrice = new BigDecimal(String.valueOf(tr.get("selling_price")));
                BigDecimal tpCost = orderInventoryService.computeEstimatedToppingCost(branchId, tid.trim());
                toppingUnitSum = toppingUnitSum.add(tpPrice);
                toppings.add(new ResolvedTopping(tid.trim(), tpPbId, String.valueOf(tr.get("name")), tpPrice, tpCost));
            }
        }

        BigDecimal unitCost = orderInventoryService.computeEstimatedSkuCost(branchId, skuId);
        BigDecimal lineSubtotal = finalUnitPrice.add(toppingUnitSum).multiply(BigDecimal.valueOf(input.quantity()));
        return new ResolvedLine(
                "SINGLE", productId, skuId, null, priceBookId, flashSaleItemId,
                String.valueOf(sku.get("product_name")), String.valueOf(sku.get("sku_code")), String.valueOf(sku.get("variant_label")),
                input.sugar(), input.ice(), input.temp(),
                input.quantity(), catalogPrice, finalUnitPrice, unitCost, lineSubtotal, input.note(),
                toppings, List.of()
        );
    }

    private String normalizePaymentMethod(String method) {
        if (method == null || method.isBlank()) return "COD";
        String m = method.trim().toUpperCase();
        return switch (m) {
            case "VIETQR", "QR" -> "VIETQR";
            case "CASH", "TIEN_MAT" -> "CASH";
            case "BANK_TRANSFER" -> "BANK_TRANSFER";
            case "CARD" -> "CARD";
            case "MOMO" -> "MOMO";
            case "VNPAY" -> "VNPAY";
            default -> "COD";
        };
    }
}
