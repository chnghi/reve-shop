package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserAccountPrincipalService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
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

    @GetMapping("/audit-logs")
    public ApiResponse<PageResponse<Map<String, Object>>> auditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String module
    ) {
        scopeContext.requirePermission("SYSTEM.VIEW");
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (module != null && !module.isBlank()) {
            where.append(" AND al.entity_type = ?");
            params.add(module.trim().toUpperCase());
        }
        Long total = jdbc.queryForObject("SELECT count(*) FROM audit_logs al" + where, Long.class, params.toArray());
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT al.*, ua.username AS actor_username, b.code AS branch_code
                FROM audit_logs al
                LEFT JOIN user_accounts ua ON ua.id = al.actor_account_id
                LEFT JOIN branches b ON b.id = al.branch_id
                """ + where + " ORDER BY al.created_at DESC LIMIT ? OFFSET ?",
                qParams.toArray()
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/settings")
    public ApiResponse<Map<String, Object>> getSettings() {
        scopeContext.requirePermission("SYSTEM.VIEW");
        return ApiResponse.ok(Map.of(
                "brandName", "Rêve Café & Tea",
                "defaultTaxRate", 0.08,
                "currency", "VND",
                "timezone", "Asia/Ho_Chi_Minh"
        ));
    }

    @DeleteMapping("/{resource}/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable String resource, @PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu hệ thống (SYSTEM).");
    }
}
