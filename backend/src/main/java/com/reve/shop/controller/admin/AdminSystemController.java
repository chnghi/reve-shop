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
        List<Map<String, Object>> users = jdbc.queryForList(
                """
                SELECT ua.id, ua.username, ua.email, ua.account_type, ua.employee_id, ua.status, ua.last_login_at,
                       e.full_name, e.employee_code
                FROM user_accounts ua
                LEFT JOIN employees e ON e.id = ua.employee_id
                WHERE ua.account_type = 'EMPLOYEE'
                ORDER BY ua.id
                """
        );
        List<Map<String, Object>> scopes = jdbc.queryForList(
                """
                SELECT urs.id, urs.user_account_id, r.code AS role_code, r.name AS role_name,
                       urs.scope_type, m.code AS market_code, b.code AS branch_code, urs.is_active
                FROM user_role_scopes urs
                JOIN roles r ON r.id = urs.role_id
                LEFT JOIN markets m ON m.id = urs.market_id
                LEFT JOIN branches b ON b.id = urs.branch_id
                ORDER BY urs.id
                """
        );
        Map<Long, List<Map<String, Object>>> byUser = new LinkedHashMap<>();
        for (Map<String, Object> s : scopes) {
            Long uid = ((Number) s.get("user_account_id")).longValue();
            byUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(s);
        }
        for (Map<String, Object> u : users) {
            Long uid = ((Number) u.get("id")).longValue();
            List<Map<String, Object>> userScopes = byUser.getOrDefault(uid, List.of());
            u.put("roleScopes", userScopes);
            Map<String, Object> primary = userScopes.stream()
                    .filter(s -> Boolean.TRUE.equals(s.get("is_active")))
                    .findFirst()
                    .orElse(userScopes.isEmpty() ? null : userScopes.get(0));
            u.put("role_code", primary != null ? primary.get("role_code") : null);
            u.put("role_name", primary != null ? primary.get("role_name") : null);
            u.put("scope_type", primary != null ? primary.get("scope_type") : null);
            u.put("market_code", primary != null ? primary.get("market_code") : null);
            u.put("branch_code", primary != null ? primary.get("branch_code") : null);
        }
        return ApiResponse.ok(users);
    }

    @PostMapping("/users")
    @Transactional
    public ApiResponse<Map<String, Object>> createUser(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        String username = body.get("username") != null ? String.valueOf(body.get("username")).trim() : "";
        String email = body.get("email") != null ? String.valueOf(body.get("email")).trim() : "";
        String rawPass = body.get("password") != null ? String.valueOf(body.get("password")) : "";
        if (username.isBlank() || email.isBlank() || rawPass.length() < 6) {
            throw ApiException.badRequest("Username, email và mật khẩu (>= 6 ký tự) là bắt buộc.");
        }
        Long employeeId = null;
        if (body.get("employeeId") != null) {
            employeeId = ((Number) body.get("employeeId")).longValue();
        } else if (body.get("employeeCode") != null && !String.valueOf(body.get("employeeCode")).isBlank()) {
            List<Long> eIds = jdbc.queryForList("SELECT id FROM employees WHERE employee_code = ?", Long.class, String.valueOf(body.get("employeeCode")).trim().toUpperCase());
            if (!eIds.isEmpty()) employeeId = eIds.get(0);
        }

        String hash = passwordEncoder.encode(rawPass);
        Long accountId = jdbc.queryForObject(
                """
                INSERT INTO user_accounts (username, password_hash, email, account_type, employee_id, status)
                VALUES (?, ?, ?, 'EMPLOYEE', ?, 'ACTIVE') RETURNING id
                """,
                Long.class, username, hash, email, employeeId
        );

        replaceUserRoleScopes(accountId, body);
        principalService.evictCache();

        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, 'USER_CREATE', 'SYSTEM', ?, ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), String.valueOf(accountId), username, "Tạo tài khoản nhân viên " + username
        );
        return ApiResponse.created(Map.of("id", accountId, "username", username, "email", email, "status", "ACTIVE"));
    }

    @PutMapping("/users/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> replaceUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> existing = jdbc.queryForList("SELECT id, username, status FROM user_accounts WHERE id = ? AND account_type = 'EMPLOYEE'", id);
        if (existing.isEmpty()) throw ApiException.notFound("Không tìm thấy tài khoản #" + id);

        if (body.containsKey("email") && body.get("email") != null) {
            jdbc.update("UPDATE user_accounts SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", String.valueOf(body.get("email")).trim(), id);
        }
        if (body.containsKey("status") && body.get("status") != null) {
            String nextStatus = normalizeUserStatus(String.valueOf(body.get("status")));
            guardCriticalAdminAccount(actor, id, nextStatus);
            jdbc.update("UPDATE user_accounts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", nextStatus, id);
        }
        if (body.containsKey("password") && body.get("password") != null && !String.valueOf(body.get("password")).isBlank()) {
            String hash = passwordEncoder.encode(String.valueOf(body.get("password")));
            jdbc.update("UPDATE user_accounts SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", hash, id);
        }
        if (body.containsKey("roleScopes") || body.containsKey("role") || body.containsKey("roleCode")) {
            replaceUserRoleScopes(id, body);
        }
        principalService.evictCache();
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, reason)
                VALUES (?, ?, 'USER_UPDATE', 'SYSTEM', ?, ?, 'SUCCESS', 'Cập nhật tài khoản & phân quyền')
                """,
                actor.getAccountId(), actor.getRoleCode(), String.valueOf(id), String.valueOf(existing.get(0).get("username"))
        );
        return ApiResponse.ok(Map.of("id", id, "updated", true));
    }

    @PatchMapping("/users/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> existing = jdbc.queryForList("SELECT id, username, status FROM user_accounts WHERE id = ?", id);
        if (existing.isEmpty()) throw ApiException.notFound("Không tìm thấy tài khoản #" + id);
        String username = String.valueOf(existing.get(0).get("username"));
        String currentStatus = String.valueOf(existing.get(0).get("status"));
        if (body.containsKey("status") && body.get("status") != null) {
            String status = normalizeUserStatus(String.valueOf(body.get("status")));
            guardCriticalAdminAccount(actor, id, status);
            jdbc.update("UPDATE user_accounts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", status, id);
            String beforeJson = "{\"status\":\"" + currentStatus + "\"}";
            String afterJson = "{\"status\":\"" + status + "\"}";
            currentStatus = status;
            jdbc.update(
                    """
                    INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, before_data, after_data, reason)
                    VALUES (?, ?, 'USER_STATUS_UPDATE', 'SYSTEM', ?, ?, 'SUCCESS', ?::jsonb, ?::jsonb, ?)
                    """,
                    actor.getAccountId(), actor.getRoleCode(), String.valueOf(id), username,
                    beforeJson, afterJson, "Đổi trạng thái tài khoản -> " + status
            );
        }
        if (body.containsKey("password") && body.get("password") != null && !String.valueOf(body.get("password")).isBlank()) {
            String hash = passwordEncoder.encode(String.valueOf(body.get("password")));
            jdbc.update("UPDATE user_accounts SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", hash, id);
        }
        principalService.evictCache();
        return ApiResponse.ok(Map.of("id", id, "username", username, "status", currentStatus, "updated", true));
    }

    private String normalizeUserStatus(String raw) {
        String up = raw.trim().toUpperCase();
        if (!Set.of("ACTIVE", "LOCKED", "DISABLED").contains(up)) {
            throw ApiException.badRequest("Trạng thái tài khoản không hợp lệ (ACTIVE, LOCKED, DISABLED).");
        }
        return up;
    }

    private void guardCriticalAdminAccount(UserPrincipal actor, Long targetId, String nextStatus) {
        if (!"ACTIVE".equals(nextStatus)) {
            if (actor.getAccountId() != null && actor.getAccountId().equals(targetId)) {
                throw ApiException.forbidden("Không thể tự khóa hoặc vô hiệu hóa tài khoản đang đăng nhập.");
            }
            Integer isSuper = jdbc.queryForObject(
                    """
                    SELECT count(*) FROM user_role_scopes urs
                    JOIN roles r ON r.id = urs.role_id
                    WHERE urs.user_account_id = ? AND urs.is_active = true AND r.code = 'SUPER_ADMIN'
                    """,
                    Integer.class, targetId
            );
            if (isSuper != null && isSuper > 0) {
                Integer activeSupers = jdbc.queryForObject(
                        """
                        SELECT count(DISTINCT ua.id) FROM user_accounts ua
                        JOIN user_role_scopes urs ON urs.user_account_id = ua.id AND urs.is_active = true
                        JOIN roles r ON r.id = urs.role_id
                        WHERE ua.status = 'ACTIVE' AND r.code = 'SUPER_ADMIN' AND ua.id <> ?
                        """,
                        Integer.class, targetId
                );
                if (activeSupers == null || activeSupers == 0) {
                    throw ApiException.forbidden("Không thể khóa/vô hiệu hóa SUPER_ADMIN hoạt động cuối cùng.");
                }
            }
        }
    }

    private void replaceUserRoleScopes(Long accountId, Map<String, Object> body) {
        List<Map<String, Object>> scopesToSave = new ArrayList<>();
        if (body.get("roleScopes") instanceof List<?> list && !list.isEmpty()) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    Map<String, Object> copy = new LinkedHashMap<>();
                    m.forEach((k, v) -> copy.put(String.valueOf(k), v));
                    scopesToSave.add(copy);
                }
            }
        } else {
            String roleCode = String.valueOf(body.getOrDefault("roleCode", body.getOrDefault("role", "BARISTA"))).trim().toUpperCase();
            String scopeBranch = body.get("scopeBranch") != null ? String.valueOf(body.get("scopeBranch")).trim() : "ALL";
            String scopeType = "GLOBAL";
            String marketId = null;
            String branchId = null;
            if (scopeBranch.startsWith("MARKET:")) {
                scopeType = "MARKET";
                marketId = scopeBranch.substring("MARKET:".length());
            } else if (!scopeBranch.isBlank() && !"ALL".equalsIgnoreCase(scopeBranch) && !"GLOBAL".equalsIgnoreCase(scopeBranch)) {
                scopeType = "BRANCH";
                branchId = scopeBranch;
            }
            Map<String, Object> single = new LinkedHashMap<>();
            single.put("roleCode", roleCode);
            single.put("scopeType", scopeType);
            if (marketId != null) single.put("marketId", marketId);
            if (branchId != null) single.put("branchId", branchId);
            scopesToSave.add(single);
        }

        jdbc.update("DELETE FROM user_role_scopes WHERE user_account_id = ?", accountId);
        for (Map<String, Object> s : scopesToSave) {
            String roleCode = String.valueOf(s.getOrDefault("roleCode", "")).trim().toUpperCase();
            List<Long> roleIds = jdbc.queryForList("SELECT id FROM roles WHERE code = ?", Long.class, roleCode);
            if (roleIds.isEmpty()) throw ApiException.badRequest("Vai trò không hợp lệ: " + roleCode);
            String scopeType = String.valueOf(s.getOrDefault("scopeType", "GLOBAL")).trim().toUpperCase();
            if (!Set.of("GLOBAL", "MARKET", "BRANCH").contains(scopeType)) {
                throw ApiException.badRequest("scopeType không hợp lệ: " + scopeType);
            }
            Long mktId = null;
            Long brId = null;
            if ("MARKET".equals(scopeType)) {
                String mCode = String.valueOf(s.getOrDefault("marketCode", s.getOrDefault("marketId", ""))).trim().toUpperCase();
                List<Long> mIds = jdbc.queryForList("SELECT id FROM markets WHERE code = ? OR id::text = ?", Long.class, mCode, mCode);
                if (mIds.isEmpty()) throw ApiException.badRequest("Thiếu hoặc sai mã thị trường cho MARKET grant.");
                mktId = mIds.get(0);
            } else if ("BRANCH".equals(scopeType)) {
                String bCode = String.valueOf(s.getOrDefault("branchCode", s.getOrDefault("branchId", ""))).trim().toUpperCase();
                List<Map<String, Object>> bRows = jdbc.queryForList("SELECT id, market_id FROM branches WHERE code = ? OR id::text = ?", bCode, bCode);
                if (bRows.isEmpty()) throw ApiException.badRequest("Thiếu hoặc sai mã chi nhánh cho BRANCH grant.");
                brId = ((Number) bRows.get(0).get("id")).longValue();
                mktId = bRows.get(0).get("market_id") != null ? ((Number) bRows.get(0).get("market_id")).longValue() : null;
            }
            boolean active = s.get("isActive") == null || Boolean.TRUE.equals(s.get("isActive"));
            jdbc.update(
                    "INSERT INTO user_role_scopes (user_account_id, role_id, scope_type, market_id, branch_id, is_active) VALUES (?, ?, ?, ?, ?, ?)",
                    accountId, roleIds.get(0), scopeType, mktId, brId, active
            );
        }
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
        for (Map<String, Object> row : items) {
            row.put("before_data", parseAndSanitizeAuditJson(row.get("before_data")));
            row.put("after_data", parseAndSanitizeAuditJson(row.get("after_data")));
        }
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    private Object parseAndSanitizeAuditJson(Object raw) {
        if (raw == null) return null;
        try {
            String json = String.valueOf(raw);
            if (json.isBlank() || "null".equalsIgnoreCase(json)) return null;
            Object parsed = objectMapper.readValue(json, Object.class);
            if (parsed instanceof Map<?, ?> m) {
                Map<String, Object> clean = new java.util.LinkedHashMap<>();
                for (Map.Entry<?, ?> entry : m.entrySet()) {
                    String k = String.valueOf(entry.getKey());
                    String lk = k.toLowerCase();
                    if (lk.contains("password") || lk.contains("token") || lk.contains("secret") || lk.equals("phone") || lk.equals("email") || lk.equals("ip_address")) {
                        clean.put(k, "***");
                    } else {
                        clean.put(k, entry.getValue());
                    }
                }
                return clean;
            }
            return parsed;
        } catch (Exception e) {
            return null;
        }
    }

    private static final Map<String, Object> DEFAULT_SETTINGS = Map.ofEntries(
            Map.entry("storeName", "Rêve Café & Tea"),
            Map.entry("brandName", "Rêve Café & Tea"),
            Map.entry("brandSlogan", "Hương vị trà và cà phê phong cách Pháp thanh lịch"),
            Map.entry("hotline", "1900 8866"),
            Map.entry("contactEmail", "contact@reve.vn"),
            Map.entry("address", "123 Lê Lợi, Quận 1, TP. Hồ Chí Minh"),
            Map.entry("openingHours", "07:00 - 22:30"),
            Map.entry("shippingFee", 15000),
            Map.entry("freeShippingMinOrder", 150000),
            Map.entry("taxRate", 8),
            Map.entry("defaultTaxRate", 0.08),
            Map.entry("lowStockThreshold", 15),
            Map.entry("paymentBank", "MBBANK"),
            Map.entry("currency", "VND"),
            Map.entry("timezone", "Asia/Ho_Chi_Minh")
    );

    private static final Set<String> REQUIRED_NON_EMPTY_SETTINGS = Set.of(
            "storeName", "brandName", "hotline", "contactEmail", "address", "openingHours", "paymentBank"
    );

    private static final Set<String> ALLOWED_SETTING_KEYS = Set.of(
            "storeName", "brandName", "brandSlogan", "hotline", "contactEmail", "address",
            "openingHours", "shippingFee", "freeShippingMinOrder", "taxRate", "defaultTaxRate",
            "lowStockThreshold", "paymentBank", "currency", "timezone"
    );

    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper = new com.fasterxml.jackson.databind.ObjectMapper();

    private void ensureSettingsTable() {
        jdbc.execute(
                """
                CREATE TABLE IF NOT EXISTS system_settings (
                    setting_key VARCHAR(100) PRIMARY KEY,
                    setting_value_json TEXT NOT NULL,
                    updated_by BIGINT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
        );
        DEFAULT_SETTINGS.forEach((k, v) -> {
            try {
                jdbc.update(
                        "INSERT INTO system_settings (setting_key, setting_value_json) VALUES (?, ?) ON CONFLICT (setting_key) DO NOTHING",
                        k, objectMapper.writeValueAsString(v)
                );
            } catch (Exception ignored) {
            }
        });
    }

    private Map<String, Object> loadSettingsFromDb() {
        ensureSettingsTable();
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT setting_key, setting_value_json FROM system_settings ORDER BY setting_key");
        Map<String, Object> out = new java.util.LinkedHashMap<>(DEFAULT_SETTINGS);
        for (Map<String, Object> r : rows) {
            String k = String.valueOf(r.get("setting_key"));
            String json = String.valueOf(r.get("setting_value_json"));
            try {
                out.put(k, objectMapper.readValue(json, Object.class));
            } catch (Exception e) {
                out.put(k, json);
            }
        }
        return out;
    }

    @GetMapping("/settings")
    public ApiResponse<Map<String, Object>> getSettings() {
        scopeContext.requirePermission("SYSTEM.VIEW");
        return ApiResponse.ok(loadSettingsFromDb());
    }

    @PutMapping("/settings")
    @Transactional
    public ApiResponse<Map<String, Object>> saveSettings(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SYSTEM.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        Map<String, Object> beforeAll = loadSettingsFromDb();
        Map<String, Object> normalized = new java.util.LinkedHashMap<>();
        if (body != null) {
            body.forEach((k, v) -> {
                if (k == null || k.isBlank() || v == null) return;
                String key = k.trim();
                if (!ALLOWED_SETTING_KEYS.contains(key)) return;
                if (v instanceof String s && s.isBlank() && REQUIRED_NON_EMPTY_SETTINGS.contains(key)) {
                    return;
                }
                normalized.put(key, v);
            });
            if (normalized.containsKey("storeName") && !normalized.containsKey("brandName")) {
                normalized.put("brandName", normalized.get("storeName"));
            } else if (normalized.containsKey("brandName") && !normalized.containsKey("storeName")) {
                normalized.put("storeName", normalized.get("brandName"));
            }
            if (normalized.get("taxRate") instanceof Number numTax && !normalized.containsKey("defaultTaxRate")) {
                normalized.put("defaultTaxRate", numTax.doubleValue() / 100.0);
            }
        }
        Map<String, Object> beforeDiff = new java.util.LinkedHashMap<>();
        Map<String, Object> afterDiff = new java.util.LinkedHashMap<>();
        normalized.forEach((key, val) -> {
            try {
                if (!java.util.Objects.equals(beforeAll.get(key), val)) {
                    beforeDiff.put(key, beforeAll.get(key));
                    afterDiff.put(key, val);
                }
                String json = objectMapper.writeValueAsString(val);
                jdbc.update(
                        """
                        INSERT INTO system_settings (setting_key, setting_value_json, updated_by, updated_at)
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT (setting_key) DO UPDATE
                        SET setting_value_json = EXCLUDED.setting_value_json,
                            updated_by = EXCLUDED.updated_by,
                            updated_at = CURRENT_TIMESTAMP
                        """,
                        key, json, actor.getAccountId()
                );
            } catch (Exception e) {
                throw ApiException.badRequest("Giá trị cấu hình không hợp lệ cho key: " + key);
            }
        });
        try {
            String beforeJson = beforeDiff.isEmpty() ? null : objectMapper.writeValueAsString(beforeDiff);
            String afterJson = afterDiff.isEmpty() ? null : objectMapper.writeValueAsString(afterDiff);
            jdbc.update(
                    """
                    INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, entity_name_snapshot, result_status, before_data, after_data, reason)
                    VALUES (?, ?, 'SETTINGS_UPDATE', 'SYSTEM', 'SYSTEM_SETTINGS', 'Cấu hình hệ thống', 'SUCCESS', ?::jsonb, ?::jsonb, 'Cập nhật cấu hình vận hành & thanh toán')
                    """,
                    actor.getAccountId(), actor.getRoleCode(), beforeJson, afterJson
            );
        } catch (Exception e) {
            throw ApiException.badRequest("Không thể ghi nhận nhật ký cấu hình.");
        }
        return ApiResponse.ok(loadSettingsFromDb());
    }

    @DeleteMapping("/{resource}/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable String resource, @PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu hệ thống (SYSTEM).");
    }
}
