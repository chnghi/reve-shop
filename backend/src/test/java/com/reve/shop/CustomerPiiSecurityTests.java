package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reve.shop.common.PiiMaskingUtil;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class CustomerPiiSecurityTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private UserAccountPrincipalService principalService;

    private String tokenFor(String username) {
        UserPrincipal up = principalService.loadByUsernameOrEmail(username).orElseThrow();
        return jwtService.generateToken(up);
    }

    @Test
    void maskingHandlesNullEmptyShortAndMalformedValuesSafely() {
        assertNull(PiiMaskingUtil.maskPhone(null));
        assertEquals("", PiiMaskingUtil.maskPhone("  "));
        assertEquals("****", PiiMaskingUtil.maskPhone("1234"));
        assertEquals("091****111", PiiMaskingUtil.maskPhone("0911111111"));

        assertNull(PiiMaskingUtil.maskEmail(null));
        assertEquals("", PiiMaskingUtil.maskEmail(""));
        assertEquals("***", PiiMaskingUtil.maskEmail("not-an-email"));
        assertEquals("***", PiiMaskingUtil.maskEmail("@domain.com"));
        assertEquals("c***@reve.test", PiiMaskingUtil.maskEmail("cust.test@reve.test"));
    }

    @Test
    void authorizedAndUnauthorizedAdminPiiVisibilityAndScopeEnforced() throws Exception {
        Long hcmMarketId = jdbc.queryForObject("SELECT id FROM markets WHERE code='HCM'", Long.class);
        Long hnMarketId = jdbc.queryForObject("SELECT id FROM markets WHERE code='HN'", Long.class);
        Long hcmBranchId = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long hnBranchId = jdbc.queryForObject("SELECT id FROM branches WHERE code='HN-01'", Long.class);
        Long channelId = jdbc.queryForObject("SELECT id FROM sales_channels WHERE code='ONLINE_WEB'", Long.class);

        Long hcmCustId = jdbc.queryForObject(
                """
                INSERT INTO customers (customer_code, full_name, phone, email, primary_market_id, current_points, status)
                VALUES ('CUST-PII-HCM', 'Nguyễn PII HCM', '0988777666', 'pii.hcm@reve.test', ?, 100, 'ACTIVE')
                RETURNING id
                """,
                Long.class, hcmMarketId
        );
        jdbc.update(
                """
                INSERT INTO customer_addresses (customer_id, label, recipient_name, recipient_phone, province_code, ward_code, street_address, ward_name_snapshot, province_name_snapshot, is_default)
                VALUES (?, 'Nhà', 'Nguyễn PII HCM', '0988777666', '79', '26734', '99 Đồng Khởi Bí Mật', 'Phường Bến Nghé', 'TP. Hồ Chí Minh', true)
                """,
                hcmCustId
        );
        Long hnCustId = jdbc.queryForObject(
                """
                INSERT INTO customers (customer_code, full_name, phone, email, primary_market_id, current_points, status)
                VALUES ('CUST-PII-HN', 'Trần PII HN', '0977666555', 'pii.hn@reve.test', ?, 50, 'ACTIVE')
                RETURNING id
                """,
                Long.class, hnMarketId
        );
        jdbc.update(
                """
                INSERT INTO orders (order_code, branch_id, market_id, channel_id, fulfillment_type, customer_id,
                    customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot,
                    shipping_province_code, shipping_ward_code, shipping_street_address,
                    order_status, payment_status, subtotal_amount, total_amount)
                VALUES ('ORD-PII-HCM', ?, ?, ?, 'DELIVERY', ?, 'Nguyễn PII HCM', '0988777666', 'pii.hcm@reve.test', '79', '26734', '99 Đồng Khởi Bí Mật',
                    'CONFIRMED', 'UNPAID', 50000, 50000),
                       ('ORD-PII-HN', ?, ?, ?, 'DELIVERY', ?, 'Trần PII HN', '0977666555', 'pii.hn@reve.test', '01', '00001', '88 Tràng Tiền Bí Mật',
                    'CONFIRMED', 'UNPAID', 50000, 50000)
                """,
                hcmBranchId, hcmMarketId, channelId, hcmCustId,
                hnBranchId, hnMarketId, channelId, hnCustId
        );

        String superToken = tokenFor("test.superadmin");
        String opsToken = tokenFor("test.ops"); // MARKET HCM, no CUSTOMER_CONTACT_READ
        String hcmStoreToken = tokenFor("test.store.hcm1"); // BRANCH HCM-01, no CUSTOMERS.VIEW

        // 1. SUPER_ADMIN sees full PII
        String superCustBody = mockMvc.perform(get("/api/admin/customers/" + hcmCustId)
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(superCustBody.contains("0988777666"));
        assertTrue(superCustBody.contains("pii.hcm@reve.test"));

        // 2. OPS_MANAGER (without CUSTOMER_CONTACT_READ) receives masked PII on customer detail, list, order list, order detail, order export
        for (String url : List.of(
                "/api/admin/customers?q=CUST-PII-HCM",
                "/api/admin/customers/" + hcmCustId,
                "/api/admin/orders?q=ORD-PII-HCM",
                "/api/admin/orders/ORD-PII-HCM",
                "/api/admin/orders/export?q=ORD-PII-HCM"
        )) {
            String body = mockMvc.perform(get(url).header("Authorization", "Bearer " + opsToken))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            assertFalse(body.contains("0988777666"), "Raw phone leaked at " + url);
            assertFalse(body.contains("pii.hcm@reve.test"), "Raw email leaked at " + url);
            assertFalse(body.contains("99 Đồng Khởi Bí Mật"), "Raw address leaked at " + url);
        }

        // 3. Cross-market customer detail & points denied (403)
        mockMvc.perform(get("/api/admin/customers/" + hnCustId).header("Authorization", "Bearer " + opsToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/customers/" + hnCustId + "/points").header("Authorization", "Bearer " + opsToken))
                .andExpect(status().isForbidden());

        // 4. Cross-branch order detail denied (403)
        mockMvc.perform(get("/api/admin/orders/ORD-PII-HN").header("Authorization", "Bearer " + hcmStoreToken))
                .andExpect(status().isForbidden());

        // 5. Multi-grant: switch test.ops to second scope (STORE_MANAGER on HCM-01) -> CUSTOMERS.VIEW denied
        List<Map<String, Object>> scopes = jdbc.queryForList(
                "SELECT urs.id FROM user_role_scopes urs JOIN user_accounts ua ON ua.id=urs.user_account_id WHERE ua.username='test.ops' ORDER BY urs.id ASC"
        );
        assertTrue(scopes.size() >= 2);
        Long secondScopeId = ((Number) scopes.get(1).get("id")).longValue();
        UserPrincipal switched = principalService.loadByUsernameAndScopeId("test.ops", secondScopeId).orElseThrow();
        String switchedToken = jwtService.generateToken(switched);
        mockMvc.perform(get("/api/admin/customers/" + hcmCustId).header("Authorization", "Bearer " + switchedToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerOwnsOwnDataAndCannotAccessOtherCustomerOrAdmin() throws Exception {
        Long branchId = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long marketId = jdbc.queryForObject("SELECT id FROM markets WHERE code='HCM'", Long.class);
        Long channelId = jdbc.queryForObject("SELECT id FROM sales_channels WHERE code='ONLINE_WEB'", Long.class);

        Long custA = jdbc.queryForObject(
                "INSERT INTO customers (customer_code, full_name, phone, email, status) VALUES ('C-OWN-A','Cust A','0910000001','a@reve.test','ACTIVE') RETURNING id",
                Long.class
        );
        Long custB = jdbc.queryForObject(
                "INSERT INTO customers (customer_code, full_name, phone, email, status) VALUES ('C-OWN-B','Cust B','0910000002','b@reve.test','ACTIVE') RETURNING id",
                Long.class
        );
        jdbc.update(
                "INSERT INTO user_accounts (username, email, password_hash, account_type, customer_id, status) VALUES ('a@reve.test','a@reve.test','x','CUSTOMER',?,'ACTIVE')",
                custA
        );
        jdbc.update(
                """
                INSERT INTO orders (order_code, branch_id, market_id, channel_id, fulfillment_type, customer_id,
                    customer_name_snapshot, customer_phone_snapshot, order_status, payment_status, subtotal_amount, total_amount)
                VALUES ('ORD-OWN-A', ?, ?, ?, 'STORE_PICKUP', ?, 'Cust A', '0910000001', 'CONFIRMED', 'PAID', 50000, 50000),
                       ('ORD-OWN-B', ?, ?, ?, 'STORE_PICKUP', ?, 'Cust B', '0910000002', 'CONFIRMED', 'PAID', 50000, 50000)
                """,
                branchId, marketId, channelId, custA,
                branchId, marketId, channelId, custB
        );
        String custAToken = tokenFor("a@reve.test");

        MvcResult ownRes = mockMvc.perform(get("/api/v1/account/orders/ORD-OWN-A")
                        .header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(ownRes.getResponse().getContentAsString().contains("ORD-OWN-A"));

        mockMvc.perform(get("/api/v1/account/orders/ORD-OWN-B").header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/customers").header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isForbidden());
    }
}
