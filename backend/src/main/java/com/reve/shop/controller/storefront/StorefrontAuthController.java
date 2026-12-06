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

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.*;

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

    @GetMapping("/account/orders/{idOrCode}")
    public ApiResponse<Map<String, Object>> myOrderDetail(@PathVariable String idOrCode) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT o.*, b.code AS branch_code, b.name AS branch_name
                FROM orders o
                LEFT JOIN branches b ON b.id = o.branch_id
                WHERE o.customer_id = ? AND (o.id::text = ? OR o.order_code = ?)
                """,
                principal.getCustomerId(), idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Map<String, Object> order = new LinkedHashMap<>(rows.get(0));
        Long orderId = ((Number) order.get("id")).longValue();
        order.put("items", jdbc.queryForList("SELECT * FROM order_items WHERE order_id = ?", orderId));
        order.put("itemToppings", jdbc.queryForList(
                """
                SELECT oit.* FROM order_item_toppings oit
                JOIN order_items oi ON oi.id = oit.order_item_id
                WHERE oi.order_id = ?
                """,
                orderId
        ));
        order.put("discounts", jdbc.queryForList("SELECT * FROM order_discounts WHERE order_id = ?", orderId));
        order.put("payments", jdbc.queryForList("SELECT * FROM order_payments WHERE order_id = ? ORDER BY created_at DESC", orderId));
        return ApiResponse.ok(order);
    }

    public record UpdateProfileRequest(String fullName, String phone, String email) {}

    @PutMapping("/account/profile")
    @Transactional
    public ApiResponse<Map<String, Object>> updateProfile(@RequestBody UpdateProfileRequest req) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        jdbc.update(
                """
                UPDATE customers
                SET full_name = COALESCE(NULLIF(?, ''), full_name),
                    phone = COALESCE(NULLIF(?, ''), phone),
                    email = COALESCE(NULLIF(?, ''), email)
                WHERE id = ?
                """,
                req.fullName() == null ? "" : req.fullName().trim(),
                req.phone() == null ? "" : req.phone().trim(),
                req.email() == null ? "" : req.email().trim(),
                principal.getCustomerId()
        );
        return profile();
    }

    public record CustomerAddressRequest(
            String label,
            @NotBlank String recipientName,
            @NotBlank String recipientPhone,
            String provinceCode,
            String wardCode,
            @NotBlank String streetAddress,
            String wardNameSnapshot,
            String provinceNameSnapshot,
            Boolean isDefault
    ) {}

    @GetMapping("/account/addresses")
    public ApiResponse<List<Map<String, Object>>> listAddresses() {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        return ApiResponse.ok(jdbc.queryForList(
                "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC",
                principal.getCustomerId()
        ));
    }

    @PostMapping("/account/addresses")
    @Transactional
    public ApiResponse<Map<String, Object>> createAddress(@Valid @RequestBody CustomerAddressRequest req) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        Long custId = principal.getCustomerId();
        boolean makeDefault = Boolean.TRUE.equals(req.isDefault());
        if (makeDefault) {
            jdbc.update("UPDATE customer_addresses SET is_default = false WHERE customer_id = ?", custId);
        }
        Long id = jdbc.queryForObject(
                """
                INSERT INTO customer_addresses (
                    customer_id, label, recipient_name, recipient_phone,
                    province_code, ward_code, street_address, ward_name_snapshot, province_name_snapshot, is_default
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
                """,
                Long.class,
                custId,
                req.label() == null || req.label().isBlank() ? "Nhà riêng" : req.label().trim(),
                req.recipientName().trim(),
                req.recipientPhone().trim(),
                req.provinceCode() == null || req.provinceCode().isBlank() ? "79" : req.provinceCode().trim(),
                req.wardCode() == null || req.wardCode().isBlank() ? "26734" : req.wardCode().trim(),
                req.streetAddress().trim(),
                req.wardNameSnapshot() == null || req.wardNameSnapshot().isBlank() ? "Phường Bến Nghé" : req.wardNameSnapshot().trim(),
                req.provinceNameSnapshot() == null || req.provinceNameSnapshot().isBlank() ? "TP. Hồ Chí Minh" : req.provinceNameSnapshot().trim(),
                makeDefault
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM customer_addresses WHERE id = ?", id));
    }

    @PutMapping("/account/addresses/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateAddress(@PathVariable Long id, @Valid @RequestBody CustomerAddressRequest req) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        Long custId = principal.getCustomerId();
        List<Map<String, Object>> existing = jdbc.queryForList(
                "SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?", id, custId
        );
        if (existing.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy địa chỉ #" + id);
        }
        boolean makeDefault = Boolean.TRUE.equals(req.isDefault());
        if (makeDefault) {
            jdbc.update("UPDATE customer_addresses SET is_default = false WHERE customer_id = ?", custId);
        }
        jdbc.update(
                """
                UPDATE customer_addresses
                SET label = COALESCE(NULLIF(?, ''), label),
                    recipient_name = ?,
                    recipient_phone = ?,
                    province_code = COALESCE(NULLIF(?, ''), province_code),
                    ward_code = COALESCE(NULLIF(?, ''), ward_code),
                    street_address = ?,
                    ward_name_snapshot = COALESCE(NULLIF(?, ''), ward_name_snapshot),
                    province_name_snapshot = COALESCE(NULLIF(?, ''), province_name_snapshot),
                    is_default = ?
                WHERE id = ? AND customer_id = ?
                """,
                req.label() == null ? "" : req.label().trim(),
                req.recipientName().trim(),
                req.recipientPhone().trim(),
                req.provinceCode() == null ? "" : req.provinceCode().trim(),
                req.wardCode() == null ? "" : req.wardCode().trim(),
                req.streetAddress().trim(),
                req.wardNameSnapshot() == null ? "" : req.wardNameSnapshot().trim(),
                req.provinceNameSnapshot() == null ? "" : req.provinceNameSnapshot().trim(),
                makeDefault,
                id, custId
        );
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM customer_addresses WHERE id = ?", id));
    }

    @DeleteMapping("/account/addresses/{id}")
    public ApiResponse<Map<String, Object>> deleteAddress(@PathVariable Long id) {
        UserPrincipal principal = scopeContext.currentUser();
        if (principal.getCustomerId() == null) {
            throw ApiException.forbidden("Chỉ áp dụng cho tài khoản khách hàng.");
        }
        int deleted = jdbc.update("DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?", id, principal.getCustomerId());
        if (deleted == 0) {
            throw ApiException.notFound("Không tìm thấy địa chỉ #" + id);
        }
        return ApiResponse.ok(Map.of("deleted", true, "id", id));
    }

    public record RequestActivationRequest(@NotBlank String identifier) {}

    public record SetPasswordRequest(@NotBlank String token, @NotBlank String newPassword) {}

    @PostMapping("/auth/request-activation")
    @Transactional
    public ApiResponse<Map<String, Object>> requestActivation(@Valid @RequestBody RequestActivationRequest req) {
        ensureActivationTable();
        String ident = req.identifier().trim();
        List<Map<String, Object>> accounts = jdbc.queryForList(
                "SELECT id FROM user_accounts WHERE account_type = 'CUSTOMER' AND (LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)) LIMIT 1",
                ident, ident
        );
        if (!accounts.isEmpty()) {
            Long accountId = ((Number) accounts.get(0).get("id")).longValue();
            byte[] buf = new byte[24];
            new SecureRandom().nextBytes(buf);
            String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
            String tokenHash = sha256Hex(rawToken);
            jdbc.update("DELETE FROM customer_activation_tokens WHERE account_id = ?", accountId);
            jdbc.update(
                    "INSERT INTO customer_activation_tokens (account_id, token_hash, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '30 minutes')",
                    accountId, tokenHash
            );
        }
        return ApiResponse.ok(Map.of("requested", true, "message", "Nếu tài khoản tồn tại, hướng dẫn thiết lập mật khẩu đã được gửi."));
    }

    @PostMapping("/auth/set-password")
    @Transactional
    public ApiResponse<Map<String, Object>> setPassword(@Valid @RequestBody SetPasswordRequest req) {
        ensureActivationTable();
        if (req.newPassword().length() < 6) {
            throw ApiException.badRequest("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }
        String tokenHash = sha256Hex(req.token().trim());
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, account_id FROM customer_activation_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP FOR UPDATE",
                tokenHash
        );
        if (rows.isEmpty()) {
            throw ApiException.badRequest("Liên kết/mã kích hoạt không hợp lệ hoặc đã hết hạn.");
        }
        Long tokenId = ((Number) rows.get(0).get("id")).longValue();
        Long accountId = ((Number) rows.get(0).get("account_id")).longValue();
        jdbc.update("UPDATE user_accounts SET password_hash = ?, status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                passwordEncoder.encode(req.newPassword()), accountId);
        jdbc.update("UPDATE customer_activation_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ?", tokenId);
        return ApiResponse.ok(Map.of("updated", true));
    }

    private void ensureActivationTable() {
        jdbc.execute(
                """
                CREATE TABLE IF NOT EXISTS customer_activation_tokens (
                    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                    account_id BIGINT NOT NULL,
                    token_hash VARCHAR(128) NOT NULL UNIQUE,
                    expires_at TIMESTAMPTZ NOT NULL,
                    used_at TIMESTAMPTZ NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
        );
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
