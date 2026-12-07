package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.common.PiiMaskingUtil;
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
        assertCustomerInScope(id);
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
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT v.*,
                       COALESCE(COUNT(vu.id) FILTER (WHERE vu.status = 'CONFIRMED'), 0) AS confirmed_usage_count,
                       COALESCE(SUM(vu.reserved_discount_amount) FILTER (WHERE vu.status = 'CONFIRMED'), 0) AS total_discount_given
                FROM vouchers v
                LEFT JOIN voucher_usages vu ON vu.voucher_code = v.code
                GROUP BY v.code
                ORDER BY v.created_at DESC
                """
        ));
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

    private void assertCustomerInScope(Long customerId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT c.id, m.code AS market_code FROM customers c LEFT JOIN markets m ON m.id = c.primary_market_id WHERE c.id = ?",
                customerId
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy khách hàng #" + customerId);
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        if (effectiveMarket != null) {
            Object custMarket = rows.get(0).get("market_code");
            if (custMarket == null || !effectiveMarket.equalsIgnoreCase(String.valueOf(custMarket))) {
                throw ApiException.forbidden("Khách hàng không thuộc thị trường được cấp quyền.");
            }
        }
    }

    @GetMapping("/customers/{id}")
    public ApiResponse<Map<String, Object>> customerDetail(@PathVariable Long id) {
        scopeContext.requirePermission("CUSTOMERS.VIEW");
        assertCustomerInScope(id);
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT c.*, m.code AS primary_market_code FROM customers c LEFT JOIN markets m ON m.id = c.primary_market_id WHERE c.id = ?",
                id
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy khách hàng #" + id);
        Map<String, Object> cust = new java.util.LinkedHashMap<>(rows.get(0));
        PiiMaskingUtil.maskCustomerMap(cust, actor);
        List<Map<String, Object>> addresses = jdbc.queryForList(
                "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC",
                id
        );
        for (Map<String, Object> addr : addresses) {
            PiiMaskingUtil.maskCustomerMap(addr, actor);
        }
        cust.put("addresses", addresses);
        cust.put("pointTransactions", jdbc.queryForList("SELECT * FROM point_transactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50", id));
        return ApiResponse.ok(cust);
    }

    @PostMapping("/vouchers")
    @org.springframework.transaction.annotation.Transactional
    public ApiResponse<Map<String, Object>> createVoucher(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String name = String.valueOf(body.get("name")).trim();
        String dtype = String.valueOf(body.getOrDefault("discountType", "FIXED")).trim().toUpperCase();
        if ("FIXED_AMOUNT".equals(dtype)) dtype = "FIXED";
        if ("PERCENTAGE".equals(dtype)) dtype = "PERCENT";
        java.math.BigDecimal dval = new java.math.BigDecimal(String.valueOf(body.get("discountValue")));
        java.math.BigDecimal minOrder = body.get("minOrderValue") != null ? new java.math.BigDecimal(String.valueOf(body.get("minOrderValue"))) : java.math.BigDecimal.ZERO;
        java.math.BigDecimal maxDiscount = body.get("maxDiscount") != null ? new java.math.BigDecimal(String.valueOf(body.get("maxDiscount"))) : null;
        int usageLimit = body.get("usageLimit") instanceof Number n ? n.intValue() : 100;
        String startDate = String.valueOf(body.get("startDate"));
        String endDate = String.valueOf(body.get("endDate"));
        boolean isNewOnly = Boolean.TRUE.equals(body.get("isNewCustomerOnly"));
        Object rawScopes = body.get("scopes");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> scopes = rawScopes instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        String scopeMode = scopes.isEmpty() ? "ALL" : "RESTRICTED";
        jdbc.update(
                """
                INSERT INTO vouchers (code, name, discount_type, discount_value, min_order_value, max_discount, usage_limit, is_new_customer_only, scope_mode, start_date, end_date, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?::timestamptz, ?::timestamptz, true)
                """,
                code, name, dtype, dval, minOrder, maxDiscount, usageLimit, isNewOnly, scopeMode, startDate, endDate
        );
        for (Map<String, Object> s : scopes) {
            String dim = String.valueOf(s.get("scopeDimension")).trim().toUpperCase();
            Long marketId = s.get("marketId") instanceof Number n ? n.longValue() : null;
            Long branchId = s.get("branchId") instanceof Number n ? n.longValue() : null;
            Long channelId = s.get("channelId") instanceof Number n ? n.longValue() : null;
            String categoryId = s.get("categoryId") != null ? String.valueOf(s.get("categoryId")).trim() : null;
            Long productId = s.get("productId") instanceof Number n ? n.longValue() : null;
            Long productSkuId = s.get("productSkuId") instanceof Number n ? n.longValue() : null;
            jdbc.update(
                    """
                    INSERT INTO voucher_scopes (voucher_code, scope_dimension, market_id, branch_id, channel_id, category_id, product_id, product_sku_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    code, dim, marketId, branchId, channelId, categoryId, productId, productSkuId
            );
        }
        Map<String, Object> created = new java.util.LinkedHashMap<>(jdbc.queryForMap("SELECT * FROM vouchers WHERE code = ?", code));
        created.put("scopes", jdbc.queryForList("SELECT * FROM voucher_scopes WHERE voucher_code = ?", code));
        return ApiResponse.created(created);
    }

    @PutMapping("/vouchers/{code}")
    public ApiResponse<Map<String, Object>> updateVoucher(@PathVariable String code, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        int updated = jdbc.update(
                """
                UPDATE vouchers
                SET name = COALESCE(?, name),
                    usage_limit = COALESCE(?, usage_limit),
                    is_active = COALESCE(?, is_active)
                WHERE UPPER(code) = UPPER(?)
                """,
                body.get("name"),
                body.get("usageLimit") instanceof Number n ? n.intValue() : null,
                body.get("isActive") instanceof Boolean b ? b : null,
                code
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy voucher: " + code);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM vouchers WHERE UPPER(code) = UPPER(?)", code));
    }

    @PostMapping("/flash-sales")
    public ApiResponse<Map<String, Object>> createFlashSale(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String name = String.valueOf(body.get("name")).trim();
        Long marketId = body.get("marketId") instanceof Number n ? n.longValue() : null;
        Long branchId = body.get("branchId") instanceof Number n ? scopeContext.resolveBranchId(n.longValue()) : null;
        String startTime = String.valueOf(body.get("startTime"));
        String endTime = String.valueOf(body.get("endTime"));
        Long id = jdbc.queryForObject(
                """
                INSERT INTO flash_sales (code, name, market_id, branch_id, start_time, end_time, is_active)
                VALUES (?, ?, ?, ?, ?::timestamptz, ?::timestamptz, true) RETURNING id
                """,
                Long.class, code, name, marketId, branchId, startTime, endTime
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM flash_sales WHERE id = ?", id));
    }

    @PatchMapping("/flash-sales/{id}/status")
    public ApiResponse<Map<String, Object>> toggleFlashSaleStatus(@PathVariable Long id) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, is_active FROM flash_sales WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy flash sale #" + id);
        boolean next = !Boolean.TRUE.equals(rows.get(0).get("is_active"));
        jdbc.update("UPDATE flash_sales SET is_active = ? WHERE id = ?", next, id);
        return ApiResponse.ok(Map.of("id", id, "isActive", next));
    }

    @PostMapping("/loyalty-gifts")
    public ApiResponse<Map<String, Object>> createLoyaltyGift(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String name = String.valueOf(body.get("name")).trim();
        int pointsRequired = ((Number) body.get("pointsRequired")).intValue();
        Long id = jdbc.queryForObject(
                "INSERT INTO loyalty_reward_items (code, name, description, points_required, is_active) VALUES (?, ?, ?, ?, true) RETURNING id",
                Long.class, code, name, body.get("description"), pointsRequired
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM loyalty_reward_items WHERE id = ?", id));
    }

    @PutMapping("/loyalty-gifts/{id}")
    public ApiResponse<Map<String, Object>> updateLoyaltyGift(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PROMOTIONS.EDIT");
        int updated = jdbc.update(
                """
                UPDATE loyalty_reward_items
                SET name = COALESCE(?, name),
                    points_required = COALESCE(?, points_required),
                    is_active = COALESCE(?, is_active)
                WHERE id = ?
                """,
                body.get("name"),
                body.get("pointsRequired") instanceof Number n ? n.intValue() : null,
                body.get("isActive") instanceof Boolean b ? b : null,
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy quà đổi điểm #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM loyalty_reward_items WHERE id = ?", id));
    }
}
