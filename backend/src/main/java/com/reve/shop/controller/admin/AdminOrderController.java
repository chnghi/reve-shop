package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import com.reve.shop.service.FastQueryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;
    private final FastQueryService fastQueryService;
    private final PasswordEncoder passwordEncoder;

    public AdminOrderController(
            JdbcTemplate jdbc,
            ScopeContext scopeContext,
            FastQueryService fastQueryService,
            PasswordEncoder passwordEncoder
    ) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
        this.fastQueryService = fastQueryService;
        this.passwordEncoder = passwordEncoder;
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
        Long total = params.isEmpty()
                ? fastQueryService.estimatedRowCount("orders")
                : jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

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
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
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

        Long orderId = ((Number) order.get("id")).longValue();
        order.put("items", jdbc.queryForList("SELECT * FROM order_items WHERE order_id = ?", orderId));
        order.put("statusHistory", jdbc.queryForList("SELECT * FROM order_status_history WHERE order_id = ? ORDER BY changed_at DESC", orderId));
        return ApiResponse.ok(order);
    }

    public record UpdateOrderStatusRequest(@NotBlank String status, String note, String paymentStatus) {}

    @PatchMapping("/{idOrCode}/status")
    @Transactional
    public ApiResponse<Map<String, Object>> updateStatus(
            @PathVariable String idOrCode,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        scopeContext.requirePermission("ORDERS.EDIT");
        UserPrincipal actor = scopeContext.currentUser();

        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.id, o.order_code, o.order_status, o.payment_status, o.total_amount,
                       o.customer_id, o.customer_name_snapshot, o.customer_phone_snapshot, o.customer_email_snapshot,
                       b.code AS branch_code, b.id AS branch_id
                FROM orders o JOIN branches b ON b.id = o.branch_id
                WHERE o.id::text = ? OR o.order_code = ?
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
        String oldStatus = (String) existing.get("order_status");

        if ("CANCELLED".equals(newStatus) && !"SUPER_ADMIN".equals(actor.getRoleCode())
                && !"OPS_MANAGER".equals(actor.getRoleCode())
                && !"STORE_MANAGER".equals(actor.getRoleCode())
                && !"SHIFT_LEADER".equals(actor.getRoleCode())) {
            throw ApiException.forbidden("Vai trò hiện tại không có quyền hủy đơn hàng.");
        }

        if ("REFUNDED".equalsIgnoreCase(req.paymentStatus()) && !"SUPER_ADMIN".equals(actor.getRoleCode())
                && !"ACCOUNTANT".equals(actor.getRoleCode())
                && !"OPS_MANAGER".equals(actor.getRoleCode())) {
            throw ApiException.forbidden("Không có quyền duyệt hoàn tiền.");
        }

        if ("CANCELLED".equals(newStatus)) {
            jdbc.update(
                    "UPDATE orders SET order_status = 'CANCELLED', cancel_reason = ?, cancelled_by_employee_id = ?, cancelled_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    req.note(), actor.getEmployeeId(), id
            );
        } else if ("COMPLETED".equals(newStatus)) {
            jdbc.update(
                    "UPDATE orders SET order_status = 'COMPLETED', completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    id
            );
        } else {
            jdbc.update("UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", newStatus, id);
        }

        boolean becomesPaid = false;
        if (req.paymentStatus() != null && !req.paymentStatus().isBlank()) {
            String pay = req.paymentStatus().trim().toUpperCase();
            if ("PAID".equals(pay)) {
                jdbc.update("UPDATE orders SET payment_status = 'PAID', paid_amount = total_amount, updated_at = CURRENT_TIMESTAMP WHERE id = ?", id);
                becomesPaid = true;
            } else {
                jdbc.update("UPDATE orders SET payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", pay, id);
            }
        } else if ("COMPLETED".equals(newStatus) && "UNPAID".equalsIgnoreCase(String.valueOf(existing.get("payment_status")))) {
            jdbc.update("UPDATE orders SET payment_status = 'PAID', paid_amount = total_amount, updated_at = CURRENT_TIMESTAMP WHERE id = ?", id);
            becomesPaid = true;
        }

        Map<String, Object> autoCreatedAccount = becomesPaid ? provisionCustomerAccountIfGuest(id, existing) : null;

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
                String.valueOf(id), (String) existing.get("order_code"),
                oldStatus + " -> " + newStatus + (req.note() != null ? " (" + req.note() + ")" : "")
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id);
        result.put("oldStatus", oldStatus);
        result.put("newStatus", newStatus);
        if (autoCreatedAccount != null) {
            result.put("autoCreatedAccount", autoCreatedAccount);
        }
        return ApiResponse.ok(result);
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
        String last4 = digits.length() >= 4 ? digits.substring(digits.length() - 4) : "1234";
        String defaultPassword = "reve" + last4;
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

        String hash = passwordEncoder.encode(defaultPassword);
        jdbc.update(
                """
                INSERT INTO user_accounts (username, password_hash, email, account_type, customer_id, status)
                VALUES (?, ?, ?, 'CUSTOMER', ?, 'ACTIVE')
                """,
                username, hash, accountEmail, customerId
        );
        jdbc.update("UPDATE orders SET customer_id = ? WHERE id = ?", customerId, orderId);

        Map<String, Object> created = new LinkedHashMap<>();
        created.put("created", true);
        created.put("customerId", customerId);
        created.put("username", username);
        created.put("email", accountEmail);
        created.put("fullName", fullName);
        created.put("defaultPassword", defaultPassword);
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

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu đơn hàng (ORDERS).");
    }
}
