package com.reve.shop.security;

import com.reve.shop.common.ApiException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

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
    public java.util.Optional<UserPrincipal> loadByUsernameOrEmail(String identifier) {
        String sql = """
            SELECT ua.id, ua.username, ua.password_hash, ua.email, ua.account_type,
                   ua.employee_id, ua.customer_id, ua.status,
                   COALESCE(e.full_name, c.full_name, ua.username) AS full_name,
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
            LIMIT 1
            """;

        List<Map<String, Object>> rows = jdbc.queryForList(sql, identifier.trim(), identifier.trim());
        if (rows.isEmpty()) {
            return java.util.Optional.empty();
        }
        Map<String, Object> row = rows.get(0);
        Long accountId = ((Number) row.get("id")).longValue();
        String accountType = (String) row.get("account_type");
        Long roleId = row.get("role_id") == null ? null : ((Number) row.get("role_id")).longValue();
        String roleCode = (String) row.get("role_code");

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

        return java.util.Optional.of(new UserPrincipal(
                accountId,
                (String) row.get("username"),
                (String) row.get("password_hash"),
                accountType,
                row.get("employee_id") == null ? null : ((Number) row.get("employee_id")).longValue(),
                row.get("customer_id") == null ? null : ((Number) row.get("customer_id")).longValue(),
                (String) row.get("full_name"),
                (String) row.get("email"),
                (String) row.get("status"),
                roleCode,
                (String) row.get("role_name"),
                (String) row.get("scope_type"),
                row.get("market_id") == null ? null : ((Number) row.get("market_id")).longValue(),
                (String) row.get("market_code"),
                row.get("branch_id") == null ? null : ((Number) row.get("branch_id")).longValue(),
                (String) row.get("branch_code"),
                perms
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
