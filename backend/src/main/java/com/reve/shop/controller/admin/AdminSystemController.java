package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminSystemController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;
    private final PasswordEncoder passwordEncoder;
    private final UserAccountPrincipalService principalService;

    public AdminSystemController(
            JdbcTemplate jdbc,
            ScopeContext scopeContext,
            PasswordEncoder passwordEncoder,
            UserAccountPrincipalService principalService
    ) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
        this.passwordEncoder = passwordEncoder;
        this.principalService = principalService;
    }

    @GetMapping("/users")
    public ApiResponse<List<Map<String, Object>>> listUsers() {
        scopeContext.requirePermission("SYSTEM.VIEW");
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT ua.id, ua.username, ua.email, ua.account_type, ua.status, ua.last_login_at,
                       e.full_name, e.employee_code,
                       r.code AS role_code, r.name AS role_name,
                       urs.scope_type, m.code AS market_code, b.code AS branch_code
                FROM user_accounts ua
                LEFT JOIN employees e ON e.id = ua.employee_id
                LEFT JOIN user_role_scopes urs ON urs.user_account_id = ua.id AND urs.is_active = true
                LEFT JOIN roles r ON r.id = urs.role_id
                LEFT JOIN markets m ON m.id = urs.market_id
                LEFT JOIN branches b ON b.id = urs.branch_id
                WHERE ua.account_type = 'EMPLOYEE'
                ORDER BY ua.id
                """
        );
        return ApiResponse.ok(rows);
    }

    @PatchMapping("/users/{id}")
    public ApiResponse<Map<String, Object>> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        if (body.containsKey("status")) {
            String status = String.valueOf(body.get("status")).toUpperCase();
            jdbc.update("UPDATE user_accounts SET status = ? WHERE id = ?", status, id);
        }
        if (body.containsKey("password") && body.get("password") != null && !String.valueOf(body.get("password")).isBlank()) {
            String hash = passwordEncoder.encode(String.valueOf(body.get("password")));
            jdbc.update("UPDATE user_accounts SET password_hash = ? WHERE id = ?", hash, id);
        }
        principalService.evictCache();
        return ApiResponse.ok(Map.of("id", id, "updated", true));
    }

    @GetMapping("/roles")
    public ApiResponse<Map<String, Object>> rolesAndPermissions() {
        scopeContext.requirePermission("SYSTEM.VIEW");
        List<Map<String, Object>> roles = jdbc.queryForList("SELECT * FROM roles ORDER BY id");
        List<Map<String, Object>> permissions = jdbc.queryForList("SELECT * FROM permissions ORDER BY module, id");
        List<Map<String, Object>> rolePerms = jdbc.queryForList(
                """
                SELECT r.code AS role_code, p.code AS permission_code, p.module
                FROM role_permissions rp
                JOIN roles r ON r.id = rp.role_id
                JOIN permissions p ON p.id = rp.permission_id
                """
        );
        return ApiResponse.ok(Map.of("roles", roles, "permissions", permissions, "rolePermissions", rolePerms));
    }

    @PutMapping("/roles/{roleCode}/permissions")
    @Transactional
    public ApiResponse<Map<String, Object>> updateRolePermissions(
            @PathVariable String roleCode,
            @RequestBody Map<String, Object> body
    ) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        String code = roleCode.trim().toUpperCase();
        if ("SUPER_ADMIN".equals(code)) {
            throw ApiException.forbidden("Không thể thay đổi phân quyền của SUPER_ADMIN.");
        }
        List<Map<String, Object>> roleRows = jdbc.queryForList("SELECT id FROM roles WHERE code = ?", code);
        if (roleRows.isEmpty()) throw ApiException.notFound("Không tìm thấy vai trò: " + code);
        Long roleId = ((Number) roleRows.get(0).get("id")).longValue();

        @SuppressWarnings("unchecked")
        List<String> permissionCodes = body.get("permissionCodes") instanceof List<?> list
                ? list.stream().map(String::valueOf).toList()
                : List.of();

        jdbc.update("DELETE FROM role_permissions WHERE role_id = ?", roleId);
        int inserted = 0;
        for (String pCode : permissionCodes) {
            List<Long> pIds = jdbc.queryForList("SELECT id FROM permissions WHERE code = ?", Long.class, pCode);
            if (!pIds.isEmpty()) {
                jdbc.update("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?) ON CONFLICT DO NOTHING", roleId, pIds.get(0));
                inserted++;
            }
        }
        principalService.evictCache();
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, 'RBAC_UPDATE', 'SYSTEM', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), String.valueOf(roleId), code,
                "Cập nhật " + inserted + " quyền cho vai trò " + code
        );
        return ApiResponse.ok(Map.of("roleCode", code, "updatedPermissions", inserted));
    }

    @GetMapping("/audit-logs")
    public ApiResponse<PageResponse<Map<String, Object>>> auditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String q
    ) {
        scopeContext.requirePermission("SYSTEM.VIEW");
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (module != null && !module.isBlank() && !"ALL".equalsIgnoreCase(module)) {
            where.append(" AND al.entity_type = ?");
            params.add(module.trim().toUpperCase());
        }
        if (action != null && !action.isBlank() && !"ALL".equalsIgnoreCase(action)) {
            where.append(" AND al.action = ?");
            params.add(action.trim().toUpperCase());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (COALESCE(al.reason, '') ILIKE ? OR COALESCE(al.entity_name_snapshot, '') ILIKE ? OR COALESCE(ua.username, '') ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }
        String fromJoin = " FROM audit_logs al LEFT JOIN user_accounts ua ON ua.id = al.actor_account_id LEFT JOIN branches b ON b.id = al.branch_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        List<Map<String, Object>> items = jdbc.queryForList(
                "SELECT al.*, ua.username AS actor_username, b.code AS branch_code" +
                        fromJoin + where + " ORDER BY al.created_at DESC LIMIT ? OFFSET ?",
                qParams.toArray()
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    private final Map<String, Object> runtimeSettings = new java.util.concurrent.ConcurrentHashMap<>(Map.of(
            "brandName", "Rêve Café & Tea",
            "defaultTaxRate", 0.08,
            "shippingFee", 15000,
            "freeShippingMinOrder", 150000,
            "paymentBank", "MBBANK",
            "currency", "VND",
            "timezone", "Asia/Ho_Chi_Minh"
    ));

    @GetMapping("/settings")
    public ApiResponse<Map<String, Object>> getSettings() {
        scopeContext.requirePermission("SYSTEM.VIEW");
        return ApiResponse.ok(new java.util.LinkedHashMap<>(runtimeSettings));
    }

    @PutMapping("/settings")
    public ApiResponse<Map<String, Object>> saveSettings(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        if (body != null) {
            body.forEach((k, v) -> {
                if (v != null) runtimeSettings.put(k, v);
            });
        }
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, 'SETTINGS_UPDATE', 'SYSTEM', 'SYSTEM_SETTINGS', 'Cấu hình hệ thống', 'SUCCESS', 'Cập nhật cấu hình vận hành & thanh toán')
                """,
                actor.getAccountId(), actor.getRoleCode()
        );
        return ApiResponse.ok(new java.util.LinkedHashMap<>(runtimeSettings));
    }

    @DeleteMapping("/{resource}/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable String resource, @PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu hệ thống (SYSTEM).");
    }
}
