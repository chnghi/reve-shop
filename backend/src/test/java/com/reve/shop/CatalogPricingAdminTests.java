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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class CatalogPricingAdminTests {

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
    void categoryProductSkuPricebookAndVoucherEndToEnd() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String baristaToken = tokenFor("test.barista");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String catSlug = "cat-e2e-" + suffix.toLowerCase();

        // 1. Category create & update
        mockMvc.perform(post("/api/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "slug", catSlug,
                                "name", "Danh mục " + suffix,
                                "defaultUnit", "ly",
                                "displayOrder", 99
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201));

        // 2. Product create (201)
        String prdCode = "PRD-" + suffix;
        MvcResult prdRes = mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productCode", prdCode,
                                "name", "Món Test " + suffix,
                                "slug", "mon-test-" + suffix.toLowerCase(),
                                "categoryId", catSlug,
                                "description", "Mô tả test"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long productId = objectMapper.readTree(prdRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        assertTrue(productId > 0);

        // 3. SKU create, list, update, validation & RBAC
        MvcResult skuRes = mockMvc.perform(post("/api/admin/products/" + productId + "/skus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "skuCode", "SKU-" + suffix,
                                "skuType", "STANDARD",
                                "displayLabel", "Size M",
                                "sizeCode", "M",
                                "isDefault", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long skuId = objectMapper.readTree(skuRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/admin/products/" + productId + "/skus")
                        .header("Authorization", "Bearer " + baristaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("skuCode", "SKU-BAD-" + suffix, "skuType", "STANDARD"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/products/" + productId + "/skus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("skuCode", "SKU-INV-" + suffix, "skuType", "INVALID_TYPE"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/admin/products/" + productId + "/skus")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 4. Pricebook: list items, upsert price for new SKU, verify Storefront quote
        Long globalBookId = jdbc.queryForObject("SELECT id FROM price_books WHERE is_active = true ORDER BY priority ASC LIMIT 1", Long.class);
        MvcResult adjRes = mockMvc.perform(put("/api/admin/pricing/adjust")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "priceBookId", globalBookId,
                                "productSkuId", skuId,
                                "sellingPrice", 55000
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Long pbiId = objectMapper.readTree(adjRes.getResponse().getContentAsString()).path("data").path("priceBookItemId").asLong();
        assertTrue(pbiId > 0);

        mockMvc.perform(put("/api/admin/pricing/adjust")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("priceBookItemId", pbiId, "sellingPrice", -100))))
                .andExpect(status().isBadRequest());

        MvcResult itemsRes = mockMvc.perform(get("/api/admin/pricing/items?q=" + suffix)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode items = objectMapper.readTree(itemsRes.getResponse().getContentAsString()).path("data").path("items");
        assertTrue(items.size() >= 1);
        assertEquals(0, new BigDecimal("55000").compareTo(new BigDecimal(items.get(0).path("selling_price").asText())));

        // 5. Voucher create with CATEGORY scope -> Storefront quote
        String vCode = "ADM" + suffix;
        mockMvc.perform(post("/api/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", vCode,
                                "name", "Admin Voucher " + suffix,
                                "discountType", "FIXED",
                                "discountValue", 5000,
                                "minOrderValue", 30000,
                                "usageLimit", 50,
                                "startDate", "2026-01-01T00:00:00Z",
                                "endDate", "2027-12-31T23:59:59Z",
                                "scopes", List.of(Map.of("scopeDimension", "CATEGORY", "categoryId", catSlug))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201));

        Long hcmBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        MvcResult quoteRes = mockMvc.perform(post("/api/v1/orders/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcmBranch,
                                "channelCode", "ONLINE_WEB",
                                "fulfillmentType", "PICKUP",
                                "voucherCode", vCode,
                                "items", List.of(Map.of("productSkuId", skuId, "quantity", 1))
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode q = objectMapper.readTree(quoteRes.getResponse().getContentAsString()).path("data");
        assertEquals(vCode, q.path("appliedVoucherCode").asText());
        assertEquals(0, new BigDecimal("5000").compareTo(new BigDecimal(q.path("voucherDiscount").asText())));
        assertEquals(0, new BigDecimal("50000").compareTo(new BigDecimal(q.path("totalAmount").asText())));
    }

    @Test
    void duplicateProductReturns409() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String catSlug = "cat-dup-" + suffix.toLowerCase();
        mockMvc.perform(post("/api/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "slug", catSlug,
                                "name", "Dup Cat " + suffix,
                                "defaultUnit", "ly"
                        ))))
                .andExpect(status().isOk());

        String prdCode = "PRD-DUP-" + suffix;
        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productCode", prdCode,
                                "name", "Dup Prod " + suffix,
                                "slug", "dup-prod-" + suffix.toLowerCase(),
                                "categoryId", catSlug
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productCode", prdCode,
                                "name", "Dup Prod 2 " + suffix,
                                "slug", "dup-prod2-" + suffix.toLowerCase(),
                                "categoryId", catSlug
                        ))))
                .andExpect(status().isConflict());
    }
}
