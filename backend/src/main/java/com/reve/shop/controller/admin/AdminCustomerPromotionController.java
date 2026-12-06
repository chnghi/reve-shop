package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import com.reve.shop.service.FastQueryService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminCustomerPromotionController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;
    private final FastQueryService fastQueryService;

    public AdminCustomerPromotionController(JdbcTemplate jdbc, ScopeContext scopeContext, FastQueryService fastQueryService) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
        this.fastQueryService = fastQueryService;
    }

    @GetMapping("/customers")
    public ApiResponse<PageResponse<Map<String, Object>>> listCustomers(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String marketCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("CUSTOMERS.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(marketCode);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            where.append(" AND c.status = ?");
            params.add(status.trim().toUpperCase());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (c.full_name ILIKE ? OR c.phone LIKE ? OR c.customer_code ILIKE ? OR COALESCE(c.email, '') ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        String fromJoin = " FROM customers c LEFT JOIN markets m ON m.id = c.primary_market_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        UserPrincipal actor = scopeContext.currentUser();
        boolean maskContact = !"SUPER_ADMIN".equals(actor.getRoleCode()) && !actor.hasPermission("CUSTOMER_CONTACT_READ");

        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT c.id, c.customer_code, c.full_name,
                       CASE WHEN ? THEN CONCAT(LEFT(COALESCE(c.phone, ''), 3), '****', RIGHT(COALESCE(c.phone, ''), 3)) ELSE c.phone END AS phone,
                       CASE WHEN ? THEN '***' ELSE c.email END AS email,
                       m.code AS primary_market_code, c.current_points, c.status, c.created_at
                """ + fromJoin + where + " ORDER BY c.id DESC LIMIT ? OFFSET ?",
                prependBools(maskContact, maskContact, qParams)
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    private Object[] prependBools(boolean b1, boolean b2, List<Object> rest) {
        List<Object> all = new ArrayList<>(rest.size() + 2);
        all.add(b1);
        all.add(b2);
        all.addAll(rest);
        return all.toArray();
    }

    @GetMapping("/customers/{id}/points")
    public ApiResponse<PageResponse<Map<String, Object>>> customerPoints(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("CUSTOMERS.VIEW");
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        Long total = jdbc.queryForObject("SELECT count(*) FROM point_transactions WHERE customer_id = ?", Long.class, id);
        List<Map<String, Object>> items = jdbc.queryForList(
                "SELECT * FROM point_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
                id, safeSize, safePage * safeSize
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @PatchMapping("/customers/{id}/lock")
    public ApiResponse<Map<String, Object>> toggleLock(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        scopeContext.requirePermission("CUSTOMERS.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, status, full_name FROM customers WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy khách hàng #" + id);
        String current = String.valueOf(rows.get(0).get("status"));
        String requested = body != null && body.get("status") != null ? String.valueOf(body.get("status")).trim().toUpperCase() : null;
        if ("LOCKED".equals(requested)) requested = "BLOCKED";
        String next = (requested != null && ("ACTIVE".equals(requested) || "INACTIVE".equals(requested) || "BLOCKED".equals(requested)))
                ? requested
                : ("ACTIVE".equalsIgnoreCase(current) ? "BLOCKED" : "ACTIVE");
        String userAccStatus = "ACTIVE".equals(next) ? "ACTIVE" : "LOCKED";
        String reason = body != null && body.get("reason") != null ? String.valueOf(body.get("reason")) : "Cập nhật trạng thái tài khoản khách hàng";

        jdbc.update("UPDATE customers SET status = ? WHERE id = ?", next, id);
        jdbc.update("UPDATE user_accounts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE customer_id = ? AND account_type = 'CUSTOMER'", userAccStatus, id);
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, 'CUSTOMER_STATUS_UPDATE', 'CUSTOMERS', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), String.valueOf(id), String.valueOf(rows.get(0).get("full_name")),
                current + " -> " + next + " (" + reason + ")"
        );
        return ApiResponse.ok(Map.of("id", id, "previousStatus", current, "status", next));
    }

    @DeleteMapping("/customers/{id}")
    public ApiResponse<Void> deleteCustomerNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu khách hàng (CUSTOMERS).");
    }

    @GetMapping("/vouchers")
    public ApiResponse<List<Map<String, Object>>> listVouchers() {
        scopeContext.requirePermission("PROMOTIONS.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM vouchers ORDER BY created_at DESC"));
    }

    @PatchMapping("/vouchers/{code}/status")
    public ApiResponse<Map<String, Object>> toggleVoucherStatus(@PathVariable String code) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT code, is_active FROM vouchers WHERE UPPER(code) = UPPER(?)", code);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy voucher: " + code);
        boolean next = !Boolean.TRUE.equals(rows.get(0).get("is_active"));
        jdbc.update("UPDATE vouchers SET is_active = ? WHERE code = ?", next, rows.get(0).get("code"));
        return ApiResponse.ok(Map.of("code", rows.get(0).get("code"), "isActive", next));
    }

    @GetMapping("/flash-sales")
    public ApiResponse<List<Map<String, Object>>> listFlashSales() {
        scopeContext.requirePermission("PROMOTIONS.VIEW");
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT fs.*, m.code AS market_code, b.code AS branch_code
                FROM flash_sales fs
                LEFT JOIN markets m ON m.id = fs.market_id
                LEFT JOIN branches b ON b.id = fs.branch_id
                ORDER BY fs.start_time DESC
                """
        ));
    }

    @GetMapping("/loyalty-gifts")
    public ApiResponse<List<Map<String, Object>>> listLoyaltyGifts() {
        scopeContext.requirePermission("PROMOTIONS.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM loyalty_reward_items ORDER BY points_required ASC"));
    }
}
