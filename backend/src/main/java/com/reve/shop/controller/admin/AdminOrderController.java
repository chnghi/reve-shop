package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.common.PiiMaskingUtil;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import com.reve.shop.service.OrderInventoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;
    private final PasswordEncoder passwordEncoder;
    private final OrderInventoryService orderInventoryService;

    public AdminOrderController(
            JdbcTemplate jdbc,
            ScopeContext scopeContext,
            PasswordEncoder passwordEncoder,
            OrderInventoryService orderInventoryService
    ) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
        this.passwordEncoder = passwordEncoder;
        this.orderInventoryService = orderInventoryService;
    }

    @GetMapping
    public ApiResponse<PageResponse<Map<String, Object>>> listOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String marketCode,
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String q
    ) {
        scopeContext.requirePermission("ORDERS.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(marketCode);
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            where.append(" AND o.order_status = ?");
            params.add(status.trim().toUpperCase());
        }
        if (from != null && !from.isBlank()) {
            where.append(" AND o.created_at >= ?::date");
            params.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND o.created_at < (?::date + INTERVAL '1 day')");
            params.add(to.trim());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (o.order_code ILIKE ? OR o.customer_name_snapshot ILIKE ? OR o.customer_phone_snapshot LIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        String fromJoin = " FROM orders o JOIN branches b ON b.id = o.branch_id JOIN markets m ON m.id = o.market_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(safeSize);
        queryParams.add(safePage * safeSize);

        String sql = """
                SELECT o.id, o.order_code, b.code AS branch_code, b.name AS branch_name, m.code AS market_code,
                       o.fulfillment_type, o.customer_id, o.customer_name_snapshot, o.customer_phone_snapshot,
                       o.order_status, o.payment_status, o.inventory_status,
                       o.subtotal_amount, o.shipping_fee, o.discount_amount, o.tax_amount, o.pre_tax_amount,
                       o.total_amount, o.paid_amount, o.refunded_amount, o.total_cogs_amount, o.order_note, o.created_at
                """ + fromJoin + where + " ORDER BY o.created_at DESC LIMIT ? OFFSET ?";

        List<Map<String, Object>> items = jdbc.queryForList(sql, queryParams.toArray());
        UserPrincipal actor = scopeContext.currentUser();
        for (Map<String, Object> item : items) {
            PiiMaskingUtil.maskCustomerMap(item, actor);
        }
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String marketCode,
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String q
    ) {
        scopeContext.requirePermission("ORDERS.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(marketCode);
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            where.append(" AND o.order_status = ?");
            params.add(status.trim().toUpperCase());
        }
        if (from != null && !from.isBlank()) {
            where.append(" AND o.created_at >= ?::date");
            params.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND o.created_at < (?::date + INTERVAL '1 day')");
            params.add(to.trim());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (o.order_code ILIKE ? OR o.customer_name_snapshot ILIKE ? OR o.customer_phone_snapshot LIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.order_code, m.code AS market_code, b.code AS branch_code, o.fulfillment_type,
                       o.customer_name_snapshot, o.customer_phone_snapshot, o.order_status, o.payment_status,
                       o.subtotal_amount, o.shipping_fee, o.discount_amount, o.tax_amount, o.total_amount,
                       o.paid_amount, o.refunded_amount, o.created_at
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                """ + where + " ORDER BY o.created_at DESC",
                params.toArray()
        );

        UserPrincipal actor = scopeContext.currentUser();
        boolean maskContact = !PiiMaskingUtil.canViewFullContact(actor);
        StringBuilder csv = new StringBuilder();
        csv.append("order_code,market_code,branch_code,fulfillment_type,customer_name,customer_phone,order_status,payment_status,subtotal_amount,shipping_fee,discount_amount,tax_amount,total_amount,paid_amount,refunded_amount,created_at\n");
        for (Map<String, Object> r : rows) {
            Object phoneVal = maskContact ? PiiMaskingUtil.maskPhone(r.get("customer_phone_snapshot")) : r.get("customer_phone_snapshot");
            csv.append(csvCell(r.get("order_code"))).append(',')
               .append(csvCell(r.get("market_code"))).append(',')
               .append(csvCell(r.get("branch_code"))).append(',')
               .append(csvCell(r.get("fulfillment_type"))).append(',')
               .append(csvCell(r.get("customer_name_snapshot"))).append(',')
               .append(csvCell(phoneVal)).append(',')
               .append(csvCell(r.get("order_status"))).append(',')
               .append(csvCell(r.get("payment_status"))).append(',')
               .append(csvCell(r.get("subtotal_amount"))).append(',')
               .append(csvCell(r.get("shipping_fee"))).append(',')
               .append(csvCell(r.get("discount_amount"))).append(',')
               .append(csvCell(r.get("tax_amount"))).append(',')
               .append(csvCell(r.get("total_amount"))).append(',')
               .append(csvCell(r.get("paid_amount"))).append(',')
               .append(csvCell(r.get("refunded_amount"))).append(',')
               .append(csvCell(r.get("created_at"))).append('\n');
        }
        byte[] bytes = csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"orders-export.csv\"")
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(bytes);
    }

    @GetMapping("/{idOrCode}")
    public ApiResponse<Map<String, Object>> getOrder(@PathVariable String idOrCode) {
        scopeContext.requirePermission("ORDERS.VIEW");
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.*, b.code AS branch_code, b.name AS branch_name, m.code AS market_code
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                WHERE o.id::text = ? OR o.order_code = ?
                """,
                idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Map<String, Object> order = new LinkedHashMap<>(rows.get(0));
        scopeContext.resolveBranchCode((String) order.get("branch_code"));
        PiiMaskingUtil.maskCustomerMap(order, scopeContext.currentUser());

        Long orderId = ((Number) order.get("id")).longValue();
        order.put("items", jdbc.queryForList("SELECT * FROM order_items WHERE order_id = ?", orderId));
        order.put("itemToppings", jdbc.queryForList(
                """
                SELECT oit.* FROM order_item_toppings oit
                JOIN order_items oi ON oi.id = oit.order_item_id
                WHERE oi.order_id = ?
                """,
                orderId
        ));
        order.put("discounts", jdbc.queryForList("SELECT * FROM order_discounts WHERE order_id = ?", orderId));
        order.put("payments", jdbc.queryForList("SELECT * FROM order_payments WHERE order_id = ? ORDER BY created_at DESC", orderId));
        order.put("statusHistory", jdbc.queryForList("SELECT * FROM order_status_history WHERE order_id = ? ORDER BY changed_at DESC", orderId));
        return ApiResponse.ok(order);
    }

    public record UpdateOrderStatusRequest(@NotBlank String status, String note, String paymentStatus) {}

    public record ConfirmPaymentRequest(BigDecimal amount, String paymentMethod, String providerTxnRef, String note) {}

    public record RefundOrderRequest(BigDecimal amount, String note) {}

    @PatchMapping("/{idOrCode}/status")
    @Transactional
    public ApiResponse<Map<String, Object>> updateStatus(
            @PathVariable String idOrCode,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        scopeContext.requirePermission("ORDERS.EDIT");
        if (req.paymentStatus() != null && !req.paymentStatus().isBlank()) {
            throw ApiException.badRequest("Vui lòng sử dụng API /payment hoặc /refund để cập nhật thanh toán/hoàn tiền.");
        }
        UserPrincipal actor = scopeContext.currentUser();

        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.id, o.order_code, o.order_status, o.payment_status, o.total_amount,
                       o.customer_id, o.customer_name_snapshot, o.customer_phone_snapshot, o.customer_email_snapshot,
                       b.code AS branch_code, b.id AS branch_id
                FROM orders o JOIN branches b ON b.id = o.branch_id
                WHERE o.id::text = ? OR o.order_code = ?
                FOR UPDATE OF o
                """,
                idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Map<String, Object> existing = rows.get(0);
        Long id = ((Number) existing.get("id")).longValue();
        scopeContext.resolveBranchCode((String) existing.get("branch_code"));

        String newStatus = normalizeOrderStatusCode(req.status());
        String oldStatus = String.valueOf(existing.get("order_status"));
        String orderCode = String.valueOf(existing.get("order_code"));

        validateTransition(oldStatus, newStatus);

        if ("CANCELLED".equals(newStatus) && !"SUPER_ADMIN".equals(actor.getRoleCode())
                && !"OPS_MANAGER".equals(actor.getRoleCode())
                && !"STORE_MANAGER".equals(actor.getRoleCode())
                && !"SHIFT_LEADER".equals(actor.getRoleCode())) {
            throw ApiException.forbidden("Vai trò hiện tại không có quyền hủy đơn hàng.");
        }

        Long effectiveCustomerId = existing.get("customer_id") != null
                ? ((Number) existing.get("customer_id")).longValue()
                : null;
        BigDecimal totalAmount = new BigDecimal(String.valueOf(existing.get("total_amount")));

        if ("CANCELLED".equals(newStatus)) {
            jdbc.update(
                    "UPDATE orders SET order_status = 'CANCELLED', cancel_reason = ?, cancelled_by_employee_id = ?, cancelled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    req.note(), actor.getEmployeeId(), id
            );
            orderInventoryService.releaseReservationsForOrder(id);
            releaseOrderVouchersAndDiscounts(id, req.note());
            orderInventoryService.revertLoyaltyPointsForOrder(id, effectiveCustomerId, orderCode, false, true);
        } else if ("COMPLETED".equals(newStatus)) {
            jdbc.update(
                    "UPDATE orders SET order_status = 'COMPLETED', completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    id
            );
            orderInventoryService.consumeReservationsForOrder(id, actor.getEmployeeId(), orderCode);
            confirmOrderVouchers(id);
        } else if ("PREPARING".equals(newStatus)) {
            jdbc.update(
                    "UPDATE orders SET order_status = 'PREPARING', prepared_at = COALESCE(prepared_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    id
            );
            orderInventoryService.consumeReservationsForOrder(id, actor.getEmployeeId(), orderCode);
        } else {
            jdbc.update("UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", newStatus, id);
        }

        int earnedPoints = 0;
        if ("COMPLETED".equals(newStatus) && effectiveCustomerId != null) {
            earnedPoints = orderInventoryService.awardLoyaltyPointsForCompletedOrder(id, effectiveCustomerId, totalAmount, orderCode);
        }

        jdbc.update(
                """
                INSERT INTO order_status_history (order_id, from_status, to_status, changed_by_employee_id, reason)
                VALUES (?, ?, ?, ?, ?)
                """,
                id, oldStatus, newStatus, actor.getEmployeeId(), req.note()
        );

        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, branch_id, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, ?, 'ORDER_STATUS_UPDATE', 'ORDERS', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), ((Number) existing.get("branch_id")).longValue(),
                String.valueOf(id), orderCode,
                oldStatus + " -> " + newStatus + (req.note() != null ? " (" + req.note() + ")" : "")
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id);
        result.put("orderCode", orderCode);
        result.put("oldStatus", oldStatus);
        result.put("newStatus", newStatus);
        result.put("paymentStatus", existing.get("payment_status"));
        result.put("earnedPoints", earnedPoints);
        return ApiResponse.ok(result);
    }

    @PostMapping("/{idOrCode}/payment")
    @Transactional
    public ApiResponse<Map<String, Object>> confirmPayment(
            @PathVariable String idOrCode,
            @RequestBody(required = false) ConfirmPaymentRequest req
    ) {
        scopeContext.requirePermission("ORDERS.EDIT");
        UserPrincipal actor = scopeContext.currentUser();

        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.id, o.order_code, o.order_status, o.payment_status, o.total_amount, o.paid_amount,
                       o.customer_id, o.customer_name_snapshot, o.customer_phone_snapshot, o.customer_email_snapshot,
                       b.code AS branch_code, b.id AS branch_id
                FROM orders o JOIN branches b ON b.id = o.branch_id
                WHERE o.id::text = ? OR o.order_code = ?
                FOR UPDATE OF o
                """,
                idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Map<String, Object> existing = rows.get(0);
        Long id = ((Number) existing.get("id")).longValue();
        scopeContext.resolveBranchCode((String) existing.get("branch_code"));

        String orderStatus = String.valueOf(existing.get("order_status"));
        String payStatus = String.valueOf(existing.get("payment_status"));
        if ("CANCELLED".equals(orderStatus)) {
            throw ApiException.badRequest("Không thể xác nhận thanh toán cho đơn hàng đã hủy.");
        }
        if ("PAID".equalsIgnoreCase(payStatus) || "REFUNDED".equalsIgnoreCase(payStatus)) {
            throw ApiException.badRequest("Đơn hàng đã ở trạng thái thanh toán: " + payStatus);
        }

        BigDecimal totalAmount = new BigDecimal(String.valueOf(existing.get("total_amount")));
        BigDecimal paidAmount = (req != null && req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) > 0)
                ? req.amount() : totalAmount;
        String orderCode = String.valueOf(existing.get("order_code"));

        jdbc.update(
                "UPDATE orders SET payment_status = 'PAID', paid_amount = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                paidAmount, id
        );
        recordPaymentSucceeded(id, orderCode, paidAmount, actor.getEmployeeId());
        Map<String, Object> autoCreatedAccount = provisionCustomerAccountIfGuest(id, existing);

        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, branch_id, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, ?, 'ORDER_PAYMENT_CONFIRM', 'ORDERS', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), ((Number) existing.get("branch_id")).longValue(),
                String.valueOf(id), orderCode,
                "Xác nhận thanh toán " + paidAmount + (req != null && req.note() != null ? " (" + req.note() + ")" : "")
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id);
        result.put("orderCode", orderCode);
        result.put("paymentStatus", "PAID");
        result.put("paidAmount", paidAmount);
        if (autoCreatedAccount != null) {
            result.put("autoCreatedAccount", autoCreatedAccount);
        }
        return ApiResponse.ok(result);
    }

    @PostMapping("/{idOrCode}/refund")
    @Transactional
    public ApiResponse<Map<String, Object>> refundOrder(
            @PathVariable String idOrCode,
            @RequestBody(required = false) RefundOrderRequest req
    ) {
        scopeContext.requirePermission("ORDERS.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        if (!"SUPER_ADMIN".equals(actor.getRoleCode())
                && !"ACCOUNTANT".equals(actor.getRoleCode())
                && !"OPS_MANAGER".equals(actor.getRoleCode())) {
            throw ApiException.forbidden("Không có quyền duyệt hoàn tiền.");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.id, o.order_code, o.order_status, o.payment_status, o.total_amount, o.paid_amount, o.refunded_amount,
                       o.customer_id, b.code AS branch_code, b.id AS branch_id
                FROM orders o JOIN branches b ON b.id = o.branch_id
                WHERE o.id::text = ? OR o.order_code = ?
                FOR UPDATE OF o
                """,
                idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Map<String, Object> existing = rows.get(0);
        Long id = ((Number) existing.get("id")).longValue();
        scopeContext.resolveBranchCode((String) existing.get("branch_code"));

        String payStatus = String.valueOf(existing.get("payment_status"));
        if (!"PAID".equalsIgnoreCase(payStatus) && !"PARTIALLY_REFUNDED".equalsIgnoreCase(payStatus)) {
            throw ApiException.badRequest("Chỉ có thể hoàn tiền cho đơn hàng đã thanh toán.");
        }

        BigDecimal paidAmount = new BigDecimal(String.valueOf(existing.get("paid_amount")));
        BigDecimal alreadyRefunded = new BigDecimal(String.valueOf(existing.get("refunded_amount")));
        BigDecimal remainingRefundable = paidAmount.subtract(alreadyRefunded);
        BigDecimal refundAmount = (req != null && req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) > 0)
                ? req.amount() : remainingRefundable;
        if (refundAmount.compareTo(remainingRefundable) > 0 || refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Số tiền hoàn không hợp lệ (tối đa còn lại: " + remainingRefundable + ").");
        }

        BigDecimal newRefunded = alreadyRefunded.add(refundAmount);
        String newPayStatus = newRefunded.compareTo(paidAmount) >= 0 ? "REFUNDED" : "PARTIALLY_REFUNDED";
        String orderCode = String.valueOf(existing.get("order_code"));
        String reason = req != null ? req.note() : null;

        jdbc.update(
                "UPDATE orders SET payment_status = ?, refunded_amount = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                newPayStatus, newRefunded, id
        );
        recordRefundSucceeded(id, orderCode, refundAmount, actor.getEmployeeId(), reason);

        Long customerId = existing.get("customer_id") != null ? ((Number) existing.get("customer_id")).longValue() : null;
        int revertedPoints = orderInventoryService.revertLoyaltyPointsForOrder(id, customerId, orderCode, true, true);

        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, branch_id, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, ?, 'ORDER_REFUND', 'ORDERS', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), ((Number) existing.get("branch_id")).longValue(),
                String.valueOf(id), orderCode,
                "Hoàn tiền " + refundAmount + (reason != null ? " (" + reason + ")" : "")
        );

        return ApiResponse.ok(Map.of(
                "id", id,
                "orderCode", orderCode,
                "paymentStatus", newPayStatus,
                "refundedAmount", newRefunded,
                "revertedPoints", revertedPoints
        ));
    }

    private void validateTransition(String from, String to) {
        if (from.equals(to)) return;
        if ("CANCELLED".equals(from) || "COMPLETED".equals(from)) {
            throw ApiException.badRequest("Đơn hàng ở trạng thái " + from + " không thể chuyển sang " + to);
        }
        Set<String> allowed = switch (from) {
            case "PENDING_CONFIRM" -> Set.of("CONFIRMED", "PREPARING", "CANCELLED");
            case "CONFIRMED" -> Set.of("PREPARING", "SHIPPING", "READY_FOR_PICKUP", "COMPLETED", "CANCELLED");
            case "PREPARING" -> Set.of("READY_FOR_PICKUP", "SHIPPING", "COMPLETED", "CANCELLED");
            case "READY_FOR_PICKUP", "SHIPPING" -> Set.of("COMPLETED", "CANCELLED");
            default -> Set.of();
        };
        if (!allowed.contains(to)) {
            throw ApiException.badRequest("Chuyển trạng thái không hợp lệ: " + from + " -> " + to);
        }
    }

    private void confirmOrderVouchers(Long orderId) {
        jdbc.update(
                "UPDATE voucher_usages SET status = 'CONFIRMED', confirmed_at = CURRENT_TIMESTAMP WHERE order_id = ? AND status = 'RESERVED'",
                orderId
        );
    }

    private void releaseOrderVouchersAndDiscounts(Long orderId, String reason) {
        List<Map<String, Object>> reservedVouchers = jdbc.queryForList(
                "SELECT id, voucher_code FROM voucher_usages WHERE order_id = ? AND status = 'RESERVED' FOR UPDATE",
                orderId
        );
        for (Map<String, Object> vu : reservedVouchers) {
            jdbc.update(
                    "UPDATE voucher_usages SET status = 'RELEASED', released_at = CURRENT_TIMESTAMP, release_reason = ? WHERE id = ?",
                    reason == null ? "Hủy đơn hàng" : reason, vu.get("id")
            );
            jdbc.update(
                    "UPDATE vouchers SET used_count = GREATEST(0, used_count - 1) WHERE code = ?",
                    vu.get("voucher_code")
            );
        }
        jdbc.update("UPDATE order_discounts SET status = 'REVERTED' WHERE order_id = ? AND status = 'APPLIED'", orderId);
    }

    private void recordPaymentSucceeded(Long orderId, String orderCode, BigDecimal amount, Long employeeId) {
        int updated = jdbc.update(
                """
                UPDATE order_payments
                SET status = 'SUCCEEDED', paid_at = CURRENT_TIMESTAMP, verified_by_employee_id = COALESCE(verified_by_employee_id, ?)
                WHERE order_id = ? AND payment_type = 'PAYMENT' AND status = 'PENDING'
                """,
                employeeId, orderId
        );
        if (updated == 0 && amount.compareTo(BigDecimal.ZERO) > 0) {
            Integer existing = jdbc.queryForObject(
                    "SELECT count(*) FROM order_payments WHERE order_id = ? AND payment_type = 'PAYMENT' AND status = 'SUCCEEDED'",
                    Integer.class, orderId
            );
            if (existing == null || existing == 0) {
                jdbc.update(
                        """
                        INSERT INTO order_payments (payment_code, order_id, payment_type, payment_method, amount, status, verified_by_employee_id, paid_at, note, is_simulated)
                        VALUES (?, ?, 'PAYMENT', 'COD', ?, 'SUCCEEDED', ?, CURRENT_TIMESTAMP, 'Xác nhận thu tiền', false)
                        """,
                        "PAY-" + orderCode + "-" + System.currentTimeMillis(), orderId, amount, employeeId
                );
            }
        }
    }

    private void recordRefundSucceeded(Long orderId, String orderCode, BigDecimal amount, Long employeeId, String note) {
        if (amount.compareTo(BigDecimal.ZERO) <= 0) return;
        jdbc.update(
                """
                INSERT INTO order_payments (payment_code, order_id, payment_type, payment_method, amount, status, verified_by_employee_id, paid_at, note, is_simulated)
                VALUES (?, ?, 'REFUND', 'BANK_TRANSFER', ?, 'SUCCEEDED', ?, CURRENT_TIMESTAMP, ?, false)
                """,
                "REF-" + orderCode + "-" + System.currentTimeMillis(), orderId, amount, employeeId,
                note == null ? "Hoàn tiền hủy đơn" : note
        );
    }

    private Map<String, Object> provisionCustomerAccountIfGuest(Long orderId, Map<String, Object> order) {
        if (order.get("customer_id") != null) {
            return null;
        }
        String phone = order.get("customer_phone_snapshot") == null ? "" : String.valueOf(order.get("customer_phone_snapshot")).trim();
        String email = order.get("customer_email_snapshot") == null ? "" : String.valueOf(order.get("customer_email_snapshot")).trim();
        String fullName = order.get("customer_name_snapshot") == null ? "Khách hàng Rêve" : String.valueOf(order.get("customer_name_snapshot")).trim();
        if (phone.isBlank() && email.isBlank()) {
            return null;
        }

        List<Map<String, Object>> existingCustomers = jdbc.queryForList(
                """
                SELECT id FROM customers
                WHERE (? <> '' AND phone = ?) OR (? <> '' AND LOWER(email) = LOWER(?))
                ORDER BY id LIMIT 1
                """,
                phone, phone, email, email
        );
        if (!existingCustomers.isEmpty()) {
            Long existingCustId = ((Number) existingCustomers.get(0).get("id")).longValue();
            jdbc.update("UPDATE orders SET customer_id = ? WHERE id = ?", existingCustId, orderId);
            return null;
        }

        String digits = phone.replaceAll("[^0-9]", "");
        String username = !phone.isBlank() ? phone : email;
        String accountEmail = !email.isBlank() ? email : (digits + "@reve.vn");

        Integer existingUserCount = jdbc.queryForObject(
                "SELECT count(*) FROM user_accounts WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)",
                Integer.class, username, accountEmail
        );
        if (existingUserCount != null && existingUserCount > 0) {
            return null;
        }

        String customerCode = "CUST-" + System.currentTimeMillis();
        Long customerId = jdbc.queryForObject(
                """
                INSERT INTO customers (customer_code, full_name, phone, email, current_points, status, is_simulated)
                VALUES (?, ?, ?, ?, 0, 'ACTIVE', false)
                RETURNING id
                """,
                Long.class, customerCode, fullName, phone.isBlank() ? null : phone, accountEmail
        );

        // Không tạo mật khẩu mặc định dễ đoán và không bao giờ trả mật khẩu qua API; dùng hash ngẫu nhiên chờ khách thiết lập qua OTP/email.
        String unguessableHash = passwordEncoder.encode(UUID.randomUUID().toString());
        jdbc.update(
                """
                INSERT INTO user_accounts (username, password_hash, email, account_type, customer_id, status)
                VALUES (?, ?, ?, 'CUSTOMER', ?, 'ACTIVE')
                """,
                username, unguessableHash, accountEmail, customerId
        );
        jdbc.update("UPDATE orders SET customer_id = ? WHERE id = ?", customerId, orderId);

        Map<String, Object> created = new LinkedHashMap<>();
        created.put("created", true);
        created.put("customerId", customerId);
        created.put("customerCode", customerCode);
        created.put("username", username);
        created.put("email", accountEmail);
        created.put("fullName", fullName);
        created.put("accountSetupRequired", true);
        return created;
    }

    private String normalizeOrderStatusCode(String raw) {
        if (raw == null) return "PENDING_CONFIRM";
        String trimmed = raw.trim();
        return switch (trimmed) {
            case "Chờ xác nhận", "Đang xử lý", "PENDING" -> "PENDING_CONFIRM";
            case "Đã xác nhận" -> "CONFIRMED";
            case "Đang chuẩn bị" -> "PREPARING";
            case "Đang giao hàng", "Đang giao" -> "SHIPPING";
            case "Hoàn tất", "Hoàn thành" -> "COMPLETED";
            case "Đã hủy" -> "CANCELLED";
            default -> trimmed.toUpperCase();
        };
    }

    private String csvCell(Object val) {
        if (val == null) return "";
        String s = String.valueOf(val).replace("\"", "\"\"");
        return "\"" + s + "\"";
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu đơn hàng (ORDERS).");
    }
}
