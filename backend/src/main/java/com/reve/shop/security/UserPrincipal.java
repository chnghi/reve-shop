package com.reve.shop.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.*;

public class UserPrincipal implements UserDetails {
    private final Long accountId;
    private final String username;
    private final String passwordHash;
    private final String accountType;
    private final Long employeeId;
    private final Long customerId;
    private final String fullName;
    private final String email;
    private final String status;
    private final String roleCode;
    private final String roleName;
    private final String scopeType;
    private final Long marketId;
    private final String marketCode;
    private final Long branchId;
    private final String branchCode;
    private final Set<String> permissions;
    private final Long roleScopeId;
    private final List<Map<String, Object>> roleScopes;
    private final Collection<? extends GrantedAuthority> authorities;

    public UserPrincipal(
            Long accountId,
            String username,
            String passwordHash,
            String accountType,
            Long employeeId,
            Long customerId,
            String fullName,
            String email,
            String status,
            String roleCode,
            String roleName,
            String scopeType,
            Long marketId,
            String marketCode,
            Long branchId,
            String branchCode,
            Set<String> permissions
    ) {
        this(accountId, username, passwordHash, accountType, employeeId, customerId, fullName, email, status,
                roleCode, roleName, scopeType, marketId, marketCode, branchId, branchCode, permissions, null, List.of());
    }

    public UserPrincipal(
            Long accountId,
            String username,
            String passwordHash,
            String accountType,
            Long employeeId,
            Long customerId,
            String fullName,
            String email,
            String status,
            String roleCode,
            String roleName,
            String scopeType,
            Long marketId,
            String marketCode,
            Long branchId,
            String branchCode,
            Set<String> permissions,
            Long roleScopeId,
            List<Map<String, Object>> roleScopes
    ) {
        this.accountId = accountId;
        this.username = username;
        this.passwordHash = passwordHash;
        this.accountType = accountType;
        this.employeeId = employeeId;
        this.customerId = customerId;
        this.fullName = fullName;
        this.email = email;
        this.status = status;
        this.roleCode = roleCode;
        this.roleName = roleName;
        this.scopeType = scopeType;
        this.marketId = marketId;
        this.marketCode = marketCode;
        this.branchId = branchId;
        this.branchCode = branchCode;
        this.permissions = permissions == null ? Set.of() : Set.copyOf(permissions);
        this.roleScopeId = roleScopeId;
        this.roleScopes = roleScopes == null ? List.of() : List.copyOf(roleScopes);

        List<GrantedAuthority> auths = new ArrayList<>();
        if (roleCode != null && !roleCode.isBlank()) {
            auths.add(new SimpleGrantedAuthority("ROLE_" + roleCode));
        }
        for (String p : this.permissions) {
            auths.add(new SimpleGrantedAuthority(p));
        }
        this.authorities = Collections.unmodifiableList(auths);
    }

    public Long getAccountId() { return accountId; }
    public String getAccountType() { return accountType; }
    public Long getEmployeeId() { return employeeId; }
    public Long getCustomerId() { return customerId; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getStatus() { return status; }
    public String getRoleCode() { return roleCode; }
    public String getRoleName() { return roleName; }
    public String getScopeType() { return scopeType; }
    public Long getMarketId() { return marketId; }
    public String getMarketCode() { return marketCode; }
    public Long getBranchId() { return branchId; }
    public String getBranchCode() { return branchCode; }
    public Set<String> getPermissions() { return permissions; }
    public Long getRoleScopeId() { return roleScopeId; }
    public List<Map<String, Object>> getRoleScopes() { return roleScopes; }

    public boolean hasPermission(String permissionCode) {
        if ("SUPER_ADMIN".equals(roleCode)) {
            return true;
        }
        return permissions.contains(permissionCode);
    }

    public boolean isGlobalScope() {
        return "GLOBAL".equalsIgnoreCase(scopeType);
    }

    public boolean isMarketScope() {
        return "MARKET".equalsIgnoreCase(scopeType);
    }

    public boolean isBranchScope() {
        return "BRANCH".equalsIgnoreCase(scopeType);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return username; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return !"LOCKED".equalsIgnoreCase(status); }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return "ACTIVE".equalsIgnoreCase(status); }
}
