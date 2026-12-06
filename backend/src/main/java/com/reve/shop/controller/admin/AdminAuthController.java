package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private final UserAccountPrincipalService principalService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ScopeContext scopeContext;
    private final JdbcTemplate jdbc;

    public AdminAuthController(
            UserAccountPrincipalService principalService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            ScopeContext scopeContext,
            JdbcTemplate jdbc
    ) {
        this.principalService = principalService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.scopeContext = scopeContext;
        this.jdbc = jdbc;
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody LoginRequest req) {
        UserPrincipal principal = principalService.loadByUsernameOrEmail(req.username())
                .orElseThrow(() -> ApiException.unauthorized("Tài khoản hoặc mật khẩu quản trị không chính xác."));

        if (!"EMPLOYEE".equalsIgnoreCase(principal.getAccountType())) {
            throw ApiException.forbidden("Tài khoản này không phải tài khoản quản trị.");
        }

        UserAccountPrincipalService.assertActive(principal);

        if (!passwordEncoder.matches(req.password(), principal.getPassword())) {
            throw ApiException.unauthorized("Tài khoản hoặc mật khẩu quản trị không chính xác.");
        }

        jdbc.update("UPDATE user_accounts SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?", principal.getAccountId());

        String token = jwtService.generateToken(principal);
        Map<String, Object> data = toAuthPayload(principal);
        data.put("token", token);
        data.put("loginAt", OffsetDateTime.now().toString());
        return ApiResponse.ok(data);
    }

    @PostMapping("/logout")
    public ApiResponse<Map<String, Object>> logout() {
        return ApiResponse.ok("Đăng xuất thành công", Map.of("loggedOut", true));
    }

    @PostMapping("/switch-role")
    public ApiResponse<Map<String, Object>> switchRole(@RequestBody Map<String, Object> body) {
        UserPrincipal current = scopeContext.currentUser();
        if (body == null || body.get("roleScopeId") == null) {
            throw ApiException.badRequest("Thiếu roleScopeId.");
        }
        Long scopeId = ((Number) body.get("roleScopeId")).longValue();
        UserPrincipal switched = principalService.loadByUsernameAndScopeId(current.getUsername(), scopeId)
                .orElseThrow(() -> ApiException.forbidden("Vai trò hoặc phạm vi được chọn không thuộc tài khoản này."));
        String token = jwtService.generateToken(switched);
        Map<String, Object> data = toAuthPayload(switched);
        data.put("token", token);
        return ApiResponse.ok(data);
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me() {
        UserPrincipal principal = scopeContext.currentUser();
        return ApiResponse.ok(toAuthPayload(principal));
    }

    private Map<String, Object> toAuthPayload(UserPrincipal p) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", p.getAccountId());
        map.put("username", p.getUsername());
        map.put("fullName", p.getFullName());
        map.put("email", p.getEmail());
        map.put("status", p.getStatus());
        map.put("roleScopeId", p.getRoleScopeId());
        map.put("role", p.getRoleCode());
        map.put("roleName", p.getRoleName());
        map.put("scopeType", p.getScopeType());
        map.put("marketId", p.getMarketId());
        map.put("marketCode", p.getMarketCode());
        map.put("branchId", p.getBranchId());
        map.put("branchCode", p.getBranchCode());
        map.put("scopeMarket", p.getMarketCode());
        map.put("scopeBranch", p.getBranchCode() != null ? p.getBranchCode() : "ALL");
        map.put("permissions", p.getPermissions());
        map.put("roleScopes", p.getRoleScopes());
        return map;
    }
}
