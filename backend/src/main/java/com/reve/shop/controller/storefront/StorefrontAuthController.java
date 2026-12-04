package com.reve.shop.controller.storefront;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class StorefrontAuthController {

    private final UserAccountPrincipalService principalService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ScopeContext scopeContext;
    private final JdbcTemplate jdbc;

    public StorefrontAuthController(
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

    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank String phone,
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record CustomerLoginRequest(
            @NotBlank String identifier,
            @NotBlank String password
    ) {}

    @PostMapping("/auth/register")
    @Transactional
    public ApiResponse<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        Integer existing = jdbc.queryForObject(
                "SELECT count(*) FROM user_accounts WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)",
                Integer.class, req.email().trim(), req.email().trim()
        );
        if (existing != null && existing > 0) {
            throw ApiException.conflict("Email đã được đăng ký.");
        }

        String customerCode = "CUST-" + System.currentTimeMillis();
        Long customerId = jdbc.queryForObject(
                """
                INSERT INTO customers (customer_code, full_name, phone, email, current_points, status, is_simulated)
                VALUES (?, ?, ?, ?, 0, 'ACTIVE', false)
                RETURNING id
                """,
                Long.class, customerCode, req.fullName().trim(), req.phone().trim(), req.email().trim()
        );

        String hash = passwordEncoder.encode(req.password());
        jdbc.update(
                """
                INSERT INTO user_accounts (username, password_hash, email, account_type, customer_id, status)
                VALUES (?, ?, ?, 'CUSTOMER', ?, 'ACTIVE')
                """,
                req.email().trim(), hash, req.email().trim(), customerId
        );

        UserPrincipal principal = principalService.loadByUsernameOrEmail(req.email().trim())
                .orElseThrow(() -> ApiException.badRequest("Không thể tạo tài khoản."));
        String token = jwtService.generateToken(principal);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("customerId", customerId);
        data.put("fullName", req.fullName().trim());
        data.put("email", req.email().trim());
        data.put("phone", req.phone().trim());
        data.put("currentPoints", 0);
        return ApiResponse.created(data);
    }

    @PostMapping("/auth/login")
    public ApiResponse<Map<String, Object>> login(@Valid @RequestBody CustomerLoginRequest req) {
        UserPrincipal principal = principalService.loadByUsernameOrEmail(req.identifier())
                .orElseThrow(() -> ApiException.unauthorized("Email hoặc mật khẩu không chính xác."));

        if (!"CUSTOMER".equalsIgnoreCase(principal.getAccountType())) {
            throw ApiException.forbidden("Tài khoản này không phải tài khoản khách hàng.");
        }
        UserAccountPrincipalService.assertActive(principal);

        if (!passwordEncoder.matches(req.password(), principal.getPassword())) {
            throw ApiException.unauthorized("Email hoặc mật khẩu không chính xác.");
        }

        jdbc.update("UPDATE user_accounts SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?", principal.getAccountId());
        String token = jwtService.generateToken(principal);

        Map<String, Object> cust = jdbc.queryForMap(
                "SELECT id, customer_code, full_name, phone, email, current_points, status FROM customers WHERE id = ?",
                principal.getCustomerId()
        );

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("customerId", cust.get("id"));
        data.put("customerCode", cust.get("customer_code"));
        data.put("fullName", cust.get("full_name"));
        data.put("phone", cust.get("phone"));
        data.put("email", cust.get("email"));
        data.put("currentPoints", cust.get("current_points"));
        return ApiResponse.ok(data);
    }

    @GetMapping("/account/profile")
    public ApiResponse<Map<String, Object>> profile() {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        Map<String, Object> cust = jdbc.queryForMap(
                "SELECT id, customer_code, full_name, phone, email, current_points, status, created_at FROM customers WHERE id = ?",
                principal.getCustomerId()
        );
        return ApiResponse.ok(cust);
    }

    @GetMapping("/account/orders")
    public ApiResponse<PageResponse<Map<String, Object>>> myOrders(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        int safeSize = Math.min(100, Math.max(1, size));
        int safePage = Math.max(0, page);
        Long total = jdbc.queryForObject(
                "SELECT count(*) FROM orders WHERE customer_id = ?",
                Long.class, principal.getCustomerId()
        );
        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT o.id, o.order_code, o.order_status, o.payment_status, o.fulfillment_type,
                       o.subtotal_amount, o.shipping_fee, o.discount_amount, o.tax_amount, o.total_amount,
                       o.created_at, b.code AS branch_code, b.name AS branch_name
                FROM orders o
                LEFT JOIN branches b ON b.id = o.branch_id
                WHERE o.customer_id = ?
                ORDER BY o.created_at DESC
                LIMIT ? OFFSET ?
                """,
                principal.getCustomerId(), safeSize, safePage * safeSize
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }
}
