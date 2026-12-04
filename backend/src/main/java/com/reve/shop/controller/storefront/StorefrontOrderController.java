package com.reve.shop.controller.storefront;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.security.UserPrincipal;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/orders")
public class StorefrontOrderController {

    private final JdbcTemplate jdbc;

    public StorefrontOrderController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record OrderItemInput(
            Long productId,
            Long productSkuId,
            Long comboId,
            @NotNull @Min(1) Integer quantity,
            String note,
            List<String> toppingIds
    ) {}

    public record CreateOrderRequest(
            @NotNull Long branchId,
            String fulfillmentType,
            String customerName,
            String customerPhone,
            String customerEmail,
            String shippingAddress,
            String voucherCode,
            String paymentMethod,
            String orderNote,
            @NotEmpty List<@Valid OrderItemInput> items
    ) {}

    @PostMapping
    @Transactional
    public ApiResponse<Map<String, Object>> createOrder(@Valid @RequestBody CreateOrderRequest req) {
        List<Map<String, Object>> branches = jdbc.queryForList(
                "SELECT id, market_id, code, province_code, ward_code, ward_name_snapshot, province_name_snapshot FROM branches WHERE id = ? AND status = 'ACTIVE'",
                req.branchId()
        );
        if (branches.isEmpty()) {
            throw ApiException.badRequest("Chi nhánh không tồn tại hoặc đã ngừng hoạt động.");
        }
        Map<String, Object> branch = branches.get(0);
        Long marketId = ((Number) branch.get("market_id")).longValue();

        Long channelId = jdbc.queryForObject(
                "SELECT id FROM sales_channels WHERE code IN ('WEB', 'ONLINE', 'APP') ORDER BY id LIMIT 1",
                Long.class
        );
        if (channelId == null) {
            channelId = jdbc.queryForObject("SELECT id FROM sales_channels ORDER BY id LIMIT 1", Long.class);
        }

        Long customerId = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal up && up.getCustomerId() != null) {
            customerId = up.getCustomerId();
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderItemInput item : req.items()) {
            BigDecimal unitPrice = resolveItemUnitPrice(item);
            BigDecimal toppingSum = resolveToppingsPrice(item.toppingIds());
            subtotal = subtotal.add(unitPrice.add(toppingSum).multiply(BigDecimal.valueOf(item.quantity())));
        }

        BigDecimal discount = BigDecimal.ZERO;
        if (req.voucherCode() != null && !req.voucherCode().isBlank()) {
            List<Map<String, Object>> vouchers = jdbc.queryForList(
                    """
                    SELECT code, discount_type, discount_value, min_order_value, max_discount, is_active, start_date, end_date
                    FROM vouchers
                    WHERE code = ? AND is_active = true
                      AND CURRENT_TIMESTAMP BETWEEN start_date AND end_date
                    """,
                    req.voucherCode().trim()
            );
            if (vouchers.isEmpty()) {
                throw ApiException.badRequest("Mã voucher không hợp lệ hoặc đã hết hạn.");
            }
            Map<String, Object> v = vouchers.get(0);
            BigDecimal minOrder = v.get("min_order_value") == null ? BigDecimal.ZERO : (BigDecimal) v.get("min_order_value");
            if (subtotal.compareTo(minOrder) < 0) {
                throw ApiException.badRequest("Đơn hàng chưa đạt giá trị tối thiểu để áp dụng voucher.");
            }
            String dtype = (String) v.get("discount_type");
            BigDecimal dval = (BigDecimal) v.get("discount_value");
            if ("PERCENT".equalsIgnoreCase(dtype) || "PERCENTAGE".equalsIgnoreCase(dtype)) {
                discount = subtotal.multiply(dval).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                BigDecimal maxD = (BigDecimal) v.get("max_discount");
                if (maxD != null && discount.compareTo(maxD) > 0) {
                    discount = maxD;
                }
            } else {
                discount = dval.min(subtotal);
            }
        }

        String fulfillment = req.fulfillmentType() == null || req.fulfillmentType().isBlank() ? "DELIVERY" : req.fulfillmentType().toUpperCase();
        BigDecimal shippingFee = "DELIVERY".equals(fulfillment) ? BigDecimal.valueOf(15000) : BigDecimal.ZERO;
        BigDecimal taxRate = new BigDecimal("0.08");
        BigDecimal taxableBase = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal preTax = taxableBase.divide(BigDecimal.ONE.add(taxRate), 2, RoundingMode.HALF_UP);
        BigDecimal taxAmount = taxableBase.subtract(preTax);
        BigDecimal totalAmount = taxableBase.add(shippingFee);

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
                    'PENDING', 'UNPAID', 'PENDING',
                    ?, ?, ?, ?, ?,
                    ?, ?, 0, 0, 0,
                    0, ?, false
                ) RETURNING id
                """,
                Long.class,
                orderCode, req.branchId(), marketId, channelId, fulfillment, customerId,
                req.customerName(), req.customerPhone(), req.customerEmail(),
                branch.get("province_code"), branch.get("ward_code"), req.shippingAddress(),
                branch.get("ward_name_snapshot"), branch.get("province_name_snapshot"),
                subtotal, shippingFee, discount, taxRate, taxAmount,
                preTax, totalAmount, req.orderNote()
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", orderId);
        result.put("orderCode", orderCode);
        result.put("subtotalAmount", subtotal);
        result.put("discountAmount", discount);
        result.put("shippingFee", shippingFee);
        result.put("taxAmount", taxAmount);
        result.put("preTaxAmount", preTax);
        result.put("totalAmount", totalAmount);
        result.put("orderStatus", "PENDING");
        result.put("paymentStatus", "UNPAID");
        return ApiResponse.created(result);
    }

    private BigDecimal resolveItemUnitPrice(OrderItemInput item) {
        if (item.comboId() != null) {
            List<BigDecimal> prices = jdbc.queryForList(
                    "SELECT default_combo_price FROM combos WHERE id = ? AND is_active = true",
                    BigDecimal.class, item.comboId()
            );
            if (prices.isEmpty()) throw ApiException.badRequest("Combo không hợp lệ #" + item.comboId());
            return prices.get(0);
        }
        if (item.productSkuId() != null) {
            List<BigDecimal> prices = jdbc.queryForList(
                    """
                    SELECT COALESCE((SELECT pbi.selling_price FROM price_book_items pbi
                                     WHERE pbi.product_sku_id = ps.id ORDER BY pbi.id ASC LIMIT 1), 0)
                    FROM product_skus ps WHERE ps.id = ? AND ps.is_active = true
                    """,
                    BigDecimal.class, item.productSkuId()
            );
            if (prices.isEmpty()) throw ApiException.badRequest("SKU không hợp lệ #" + item.productSkuId());
            return prices.get(0);
        }
        if (item.productId() != null) {
            List<BigDecimal> prices = jdbc.queryForList(
                    """
                    SELECT COALESCE((SELECT pbi.selling_price FROM product_skus ps
                                     JOIN price_book_items pbi ON pbi.product_sku_id = ps.id
                                     WHERE ps.product_id = ? AND ps.is_active = true
                                     ORDER BY ps.is_default DESC, pbi.id ASC LIMIT 1), 0)
                    """,
                    BigDecimal.class, item.productId()
            );
            if (!prices.isEmpty()) return prices.get(0);
        }
        throw ApiException.badRequest("Thiếu thông tin sản phẩm/SKU hoặc combo.");
    }

    private BigDecimal resolveToppingsPrice(List<String> toppingIds) {
        if (toppingIds == null || toppingIds.isEmpty()) return BigDecimal.ZERO;
        BigDecimal sum = BigDecimal.ZERO;
        for (String tid : toppingIds) {
            List<BigDecimal> prices = jdbc.queryForList(
                    "SELECT COALESCE((SELECT selling_price FROM price_book_items WHERE topping_id = ? LIMIT 1), 0)",
                    BigDecimal.class, tid
            );
            if (!prices.isEmpty() && prices.get(0) != null) {
                sum = sum.add(prices.get(0));
            }
        }
        return sum;
    }
}
