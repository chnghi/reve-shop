package com.reve.shop.security;

import com.reve.shop.common.ApiException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class UserAccountPrincipalService implements UserDetailsService {

    private final JdbcTemplate jdbc;

    public UserAccountPrincipalService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return loadByUsernameOrEmail(username)
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy tài khoản: " + username));
    }

    @Cacheable(value = "userPrincipals", key = "#identifier.trim().toLowerCase()")
    public Optional<UserPrincipal> loadByUsernameOrEmail(String identifier) {
        return loadInternal(identifier, null);
    }

    @Cacheable(value = "userPrincipals", key = "#identifier.trim().toLowerCase() + ':' + #roleScopeId")
    public Optional<UserPrincipal> loadByUsernameAndScopeId(String identifier, Long roleScopeId) {
        return loadInternal(identifier, roleScopeId);
    }

    private Optional<UserPrincipal> loadInternal(String identifier, Long requestedScopeId) {
        String sql = """
            SELECT ua.id, ua.username, ua.password_hash, ua.email, ua.account_type,
                   ua.employee_id, ua.customer_id, ua.status,
                   COALESCE(e.full_name, c.full_name, ua.username) AS full_name,
                   urs.id AS role_scope_id,
                   r.id AS role_id, r.code AS role_code, r.name AS role_name,
                   urs.scope_type, urs.market_id, m.code AS market_code,
                   urs.branch_id, b.code AS branch_code
            FROM user_accounts ua
            LEFT JOIN employees e ON e.id = ua.employee_id
            LEFT JOIN customers c ON c.id = ua.customer_id
            LEFT JOIN user_role_scopes urs ON urs.user_account_id = ua.id AND urs.is_active = true
            LEFT JOIN roles r ON r.id = urs.role_id
            LEFT JOIN markets m ON m.id = urs.market_id
            LEFT JOIN branches b ON b.id = urs.branch_id
            WHERE LOWER(ua.username) = LOWER(?) OR LOWER(ua.email) = LOWER(?)
            ORDER BY urs.id ASC
            """;

        List<Map<String, Object>> rows = jdbc.queryForList(sql, identifier.trim(), identifier.trim());
        if (rows.isEmpty()) {
            return Optional.empty();
        }

        List<Map<String, Object>> roleScopes = new ArrayList<>();
        Map<String, Object> activeRow = rows.get(0);
        for (Map<String, Object> r : rows) {
            if (r.get("role_scope_id") != null) {
                Map<String, Object> scope = new LinkedHashMap<>();
                scope.put("id", ((Number) r.get("role_scope_id")).longValue());
                scope.put("roleCode", r.get("role_code"));
                scope.put("roleName", r.get("role_name"));
                scope.put("scopeType", r.get("scope_type"));
                scope.put("marketId", r.get("market_id"));
                scope.put("marketCode", r.get("market_code"));
                scope.put("branchId", r.get("branch_id"));
                scope.put("branchCode", r.get("branch_code"));
                roleScopes.add(scope);
                if (requestedScopeId != null && requestedScopeId.equals(((Number) r.get("role_scope_id")).longValue())) {
                    activeRow = r;
                }
            }
        }
        if (requestedScopeId != null && (activeRow.get("role_scope_id") == null || !requestedScopeId.equals(((Number) activeRow.get("role_scope_id")).longValue()))) {
            return Optional.empty();
        }

        Long accountId = ((Number) activeRow.get("id")).longValue();
        String accountType = (String) activeRow.get("account_type");
        Long roleId = activeRow.get("role_id") == null ? null : ((Number) activeRow.get("role_id")).longValue();
        String roleCode = (String) activeRow.get("role_code");
        Long activeScopeId = activeRow.get("role_scope_id") == null ? null : ((Number) activeRow.get("role_scope_id")).longValue();

        Set<String> perms = new HashSet<>();
        if (roleId != null) {
            List<String> permRows = jdbc.queryForList(
                    """
                    SELECT p.code
                    FROM role_permissions rp
                    JOIN permissions p ON p.id = rp.permission_id
                    WHERE rp.role_id = ?
                    """,
                    String.class,
                    roleId
            );
            perms.addAll(permRows);
        } else if ("CUSTOMER".equalsIgnoreCase(accountType)) {
            roleCode = "CUSTOMER";
        }

        return Optional.of(new UserPrincipal(
                accountId,
                (String) activeRow.get("username"),
                (String) activeRow.get("password_hash"),
                accountType,
                activeRow.get("employee_id") == null ? null : ((Number) activeRow.get("employee_id")).longValue(),
                activeRow.get("customer_id") == null ? null : ((Number) activeRow.get("customer_id")).longValue(),
                (String) activeRow.get("full_name"),
                (String) activeRow.get("email"),
                (String) activeRow.get("status"),
                roleCode,
                (String) activeRow.get("role_name"),
                (String) activeRow.get("scope_type"),
                activeRow.get("market_id") == null ? null : ((Number) activeRow.get("market_id")).longValue(),
                (String) activeRow.get("market_code"),
                activeRow.get("branch_id") == null ? null : ((Number) activeRow.get("branch_id")).longValue(),
                (String) activeRow.get("branch_code"),
                perms,
                activeScopeId,
                roleScopes
        ));
    }

    @CacheEvict(value = "userPrincipals", allEntries = true)
    public void evictCache() {
        // Evicts cached user principals after account updates
    }

    public static void assertActive(UserPrincipal principal) {
        if ("DISABLED".equalsIgnoreCase(principal.getStatus())) {
            throw ApiException.locked("Tài khoản đang ở trạng thái DISABLED, chưa được kích hoạt.");
        }
        if ("LOCKED".equalsIgnoreCase(principal.getStatus())) {
            throw ApiException.locked("Tài khoản đang bị khóa.");
        }
        if (!"ACTIVE".equalsIgnoreCase(principal.getStatus())) {
            throw ApiException.locked("Trạng thái tài khoản không hợp lệ.");
        }
    }
}
