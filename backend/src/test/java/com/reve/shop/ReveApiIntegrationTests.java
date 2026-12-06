package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ReveApiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UserAccountPrincipalService principalService;

    private String staffToken(String username) {
        UserPrincipal up = principalService.loadByUsernameOrEmail(username)
                .orElseThrow(() -> new IllegalStateException("Missing staff account: " + username));
        return jwtService.generateToken(up);
    }

    private String superAdminToken() {
        String username = jdbc.queryForObject(
                """
                SELECT ua.username FROM user_accounts ua
                JOIN user_role_scopes urs ON urs.user_account_id = ua.id
                JOIN roles r ON r.id = urs.role_id
                WHERE ua.account_type <> 'CUSTOMER' AND r.code = 'SUPER_ADMIN'
                LIMIT 1
                """,
                String.class
        );
        return staffToken(username);
    }

    private Long anyActiveBranchId() {
        return jdbc.queryForObject("SELECT id FROM branches WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
    }

    private Long anyActiveSkuId() {
        return jdbc.queryForObject(
                """
                SELECT ps.id FROM product_skus ps
                JOIN products p ON p.id = ps.product_id
                WHERE ps.is_active = true AND p.status = 'ACTIVE'
                ORDER BY ps.id LIMIT 1
                """,
                Long.class
        );
    }

    @Test
    void menuPriceMatchesOrderQuote() throws Exception {
        Long branchId = anyActiveBranchId();
        Map<String, Object> prodRow = jdbc.queryForMap(
                """
                SELECT p.id AS product_id, ps.id AS sku_id
                FROM products p
                JOIN product_skus ps ON ps.product_id = p.id
                WHERE p.status = 'ACTIVE' AND ps.is_active = true
                ORDER BY p.id, ps.is_default DESC, ps.id LIMIT 1
                """
        );
        Long productId = ((Number) prodRow.get("product_id")).longValue();
        Long skuId = ((Number) prodRow.get("sku_id")).longValue();

        MvcResult detailRes = mockMvc.perform(get("/api/v1/products/" + productId)
                        .param("branchId", String.valueOf(branchId))
                        .param("channelCode", "ONLINE_WEB"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode detailJson = objectMapper.readTree(detailRes.getResponse().getContentAsString());
        BigDecimal menuPrice = null;
        for (JsonNode s : detailJson.path("data").path("skus")) {
            if (s.path("id").asLong() == skuId) {
                menuPrice = new BigDecimal(s.path("price").asText());
                break;
            }
        }
        assertNotNull(menuPrice, "SKU price must appear on product detail");

        String quoteBody = objectMapper.writeValueAsString(Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "items", List.of(Map.of("productSkuId", skuId, "quantity", 2))
        ));

        MvcResult quoteRes = mockMvc.perform(post("/api/v1/orders/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode quoteJson = objectMapper.readTree(quoteRes.getResponse().getContentAsString());
        BigDecimal quoteUnit = new BigDecimal(quoteJson.path("data").path("items").get(0).path("unitPrice").asText());
        assertEquals(0, menuPrice.compareTo(quoteUnit), "Menu price and checkout quote unitPrice must match");
    }

    @Test
    void orderIdempotencyAndPaymentRefundSplit() throws Exception {
        Long branchId = anyActiveBranchId();
        Long skuId = anyActiveSkuId();
        String idemKey = "TEST-IDEM-" + UUID.randomUUID();
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));

        String orderBody = objectMapper.writeValueAsString(Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "customerName", "Khách Test",
                "customerPhone", phone,
                "paymentMethod", "VIETQR",
                "items", List.of(Map.of("productSkuId", skuId, "quantity", 1))
        ));

        MvcResult res1 = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();

        MvcResult res2 = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isOk())
                .andReturn();

        String code1 = objectMapper.readTree(res1.getResponse().getContentAsString()).path("data").path("orderCode").asText();
        String code2 = objectMapper.readTree(res2.getResponse().getContentAsString()).path("data").path("orderCode").asText();
        assertEquals(code1, code2, "Duplicate Idempotency-Key must return same orderCode");

        String adminJwt = superAdminToken();

        // Status endpoint must reject paymentStatus mutation
        mockMvc.perform(patch("/api/admin/orders/" + code1 + "/status")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\",\"paymentStatus\":\"PAID\"}"))
                .andExpect(status().isBadRequest());

        // Confirm status -> CONFIRMED
        mockMvc.perform(patch("/api/admin/orders/" + code1 + "/status")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk());

        // Separate payment confirmation -> PAID, provisions customer without returning password
        MvcResult payRes = mockMvc.perform(post("/api/admin/orders/" + code1 + "/payment")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Xác nhận thu tiền test\"}"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode payJson = objectMapper.readTree(payRes.getResponse().getContentAsString()).path("data");
        assertEquals("PAID", payJson.path("paymentStatus").asText());
        assertFalse(payJson.path("autoCreatedAccount").has("password"));
        assertFalse(payJson.path("autoCreatedAccount").has("defaultPassword"));
        assertTrue(payJson.path("autoCreatedAccount").path("accountSetupRequired").asBoolean());

        // Refund endpoint -> REFUNDED
        mockMvc.perform(post("/api/admin/orders/" + code1 + "/refund")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Hoàn tiền test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentStatus").value("REFUNDED"));
    }

    private Map<String, Object> registerTestCustomer() throws Exception {
        String phone = "09" + (10000000 + (int) (Math.random() * 89999999));
        String email = "testcust-" + UUID.randomUUID().toString().substring(0, 8) + "@reve.vn";
        String body = objectMapper.writeValueAsString(Map.of(
                "fullName", "Khách Test Loyalty",
                "phone", phone,
                "email", email,
                "password", "reve123456"
        ));
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode data = objectMapper.readTree(reg.getResponse().getContentAsString()).path("data");
        return Map.of("token", data.path("token").asText(), "customerId", data.path("customerId").asLong());
    }

    @Test
    void loyaltyA23ExactPointsDeducted() throws Exception {
        Long branchId = anyActiveBranchId();
        Long skuId = anyActiveSkuId();

        Map<String, Object> cust = registerTestCustomer();
        Long customerId = ((Number) cust.get("customerId")).longValue();
        jdbc.update("UPDATE customers SET current_points = 10000 WHERE id = ?", customerId);
        String custJwt = String.valueOf(cust.get("token"));

        String body = objectMapper.writeValueAsString(Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "redeemPoints", 9999,
                "items", List.of(Map.of("productSkuId", skuId, "quantity", 1))
        ));

        MvcResult res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + custJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();

        JsonNode data = objectMapper.readTree(res.getResponse().getContentAsString()).path("data");
        int actualRedeem = data.path("actualRedeemPoints").asInt();
        BigDecimal discount = new BigDecimal(data.path("discount").asText());
        assertTrue(actualRedeem < 9999, "Points deducted should be capped by order subtotal");
        assertEquals(0, BigDecimal.valueOf(actualRedeem * 100L).compareTo(discount),
                "Deducted points * 100 must equal actual discount");
    }

    @Test
    void rbacMarketBranchScopeAndExport() throws Exception {
        // Find a MARKET-scoped staff account and a branch outside their market
        List<Map<String, Object>> marketStaff = jdbc.queryForList(
                """
                SELECT ua.username, urs.market_id
                FROM user_accounts ua
                JOIN user_role_scopes urs ON urs.user_account_id = ua.id
                WHERE ua.account_type <> 'CUSTOMER' AND urs.scope_type = 'MARKET' AND urs.market_id IS NOT NULL
                LIMIT 1
                """
        );
        if (!marketStaff.isEmpty()) {
            String username = String.valueOf(marketStaff.get(0).get("username"));
            Long ownMarketId = ((Number) marketStaff.get(0).get("market_id")).longValue();
            List<Map<String, Object>> otherBranches = jdbc.queryForList(
                    "SELECT id, code FROM branches WHERE market_id <> ? LIMIT 1", ownMarketId
            );
            if (!otherBranches.isEmpty()) {
                String token = staffToken(username);
                String otherBranchCode = String.valueOf(otherBranches.get(0).get("code"));
                mockMvc.perform(get("/api/admin/orders")
                                .header("Authorization", "Bearer " + token)
                                .param("branchCode", otherBranchCode))
                        .andExpect(status().isForbidden());
            }
        }

        String adminJwt = superAdminToken();
        mockMvc.perform(get("/api/admin/orders/export").header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")));

        mockMvc.perform(get("/api/admin/bi/reports/export").header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")));

        mockMvc.perform(get("/api/admin/finance/export").header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")));
    }

    @Test
    void inventoryA21AuditSyncAndInsufficientBatchRejection() throws Exception {
        String adminJwt = superAdminToken();
        Long branchId = anyActiveBranchId();
        Long itemId = jdbc.queryForObject("SELECT id FROM inventory_items ORDER BY id LIMIT 1", Long.class);

        // Audit to 50.000 -> must sync both branch_inventory and inventory_batches
        mockMvc.perform(post("/api/admin/inventory/audit")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", branchId,
                                "inventoryItemId", itemId,
                                "actualQty", 50,
                                "note", "Audit sync test"
                        ))))
                .andExpect(status().isOk());

        BigDecimal onHand = jdbc.queryForObject(
                "SELECT on_hand_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?",
                BigDecimal.class, branchId, itemId
        );
        BigDecimal batchSum = jdbc.queryForObject(
                "SELECT COALESCE(SUM(remaining_qty), 0) FROM inventory_batches WHERE branch_id = ? AND inventory_item_id = ?",
                BigDecimal.class, branchId, itemId
        );
        assertEquals(0, new BigDecimal("50").compareTo(onHand));
        assertEquals(0, new BigDecimal("50").compareTo(batchSum));

        // Mark all batches for this item/branch as expired -> SALE_EXPORT issue must fail with 400
        jdbc.update("UPDATE inventory_batches SET expired_at = CURRENT_DATE - 2 WHERE branch_id = ? AND inventory_item_id = ?",
                branchId, itemId);
        mockMvc.perform(post("/api/admin/inventory/issue")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", branchId,
                                "inventoryItemId", itemId,
                                "quantity", 5,
                                "txnType", "SALE_EXPORT"
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void systemSettingsPersistedInDb() throws Exception {
        String adminJwt = superAdminToken();
        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"brandName\":\"Rêve Test Brand\",\"shippingFee\":20000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.brandName").value("Rêve Test Brand"));

        String stored = jdbc.queryForObject(
                "SELECT setting_value_json FROM system_settings WHERE setting_key = 'brandName'",
                String.class
        );
        assertTrue(stored != null && stored.contains("Rêve Test Brand"));
    }

    @Test
    void biReportNotCappedAt100AndCustomerAddressesCrud() throws Exception {
        String adminJwt = superAdminToken();
        MvcResult biRes = mockMvc.perform(get("/api/admin/bi/reports/unit-economics")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode biData = objectMapper.readTree(biRes.getResponse().getContentAsString()).path("data");
        assertTrue(biData.has("total"));
        assertEquals(biData.path("total").asInt(), biData.path("rows").size());

        // Customer addresses CRUD
        Map<String, Object> cust = registerTestCustomer();
        String custJwt = String.valueOf(cust.get("token"));

        MvcResult createAddr = mockMvc.perform(post("/api/v1/account/addresses")
                        .header("Authorization", "Bearer " + custJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"label\":\"Công ty\",\"recipientName\":\"Nguyễn Văn A\",\"recipientPhone\":\"0901234567\",\"streetAddress\":\"123 Lê Lợi\",\"isDefault\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long addrId = objectMapper.readTree(createAddr.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(get("/api/v1/account/addresses")
                        .header("Authorization", "Bearer " + custJwt))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/account/addresses/" + addrId)
                        .header("Authorization", "Bearer " + custJwt))
                .andExpect(status().isOk());
    }
}
