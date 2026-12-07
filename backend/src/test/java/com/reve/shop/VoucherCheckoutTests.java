package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class VoucherCheckoutTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;

    private String quoteBody(Long branchId, Long skuId, String voucherCode) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "voucherCode", voucherCode,
                "items", List.of(Map.of("productSkuId", skuId, "quantity", 1))
        ));
    }

    @Test
    void validFixedVoucherQuoteCheckoutAndIdempotentRetry() throws Exception {
        Long branchId = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long skuId = jdbc.queryForObject("SELECT id FROM product_skus WHERE sku_code='SKU-CF-M'", Long.class); // 45,000

        // 1. Quote with TEST10K (FIXED 10,000 -> total 35,000, preTax = 35000/1.08 = 32407.41, vat = 2592.59)
        MvcResult qRes = mockMvc.perform(post("/api/v1/orders/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody(branchId, skuId, "TEST10K")))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode q = objectMapper.readTree(qRes.getResponse().getContentAsString()).path("data");
        assertEquals("TEST10K", q.path("appliedVoucherCode").asText());
        assertEquals(0, new BigDecimal("10000").compareTo(new BigDecimal(q.path("voucherDiscount").asText())));
        assertEquals(0, new BigDecimal("35000").compareTo(new BigDecimal(q.path("totalAmount").asText())));

        // 2. Create order + Idempotency retry -> 1 order, 1 voucher_usages row
        String idemKey = "VCH-IDEM-" + UUID.randomUUID();
        String orderReq = objectMapper.writeValueAsString(Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "customerName", "Voucher Tester",
                "customerPhone", "0912000111",
                "voucherCode", "TEST10K",
                "paymentMethod", "VIETQR",
                "items", List.of(Map.of("productSkuId", skuId, "quantity", 1))
        ));
        MvcResult o1 = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON).content(orderReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        MvcResult o2 = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON).content(orderReq))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode d1 = objectMapper.readTree(o1.getResponse().getContentAsString()).path("data");
        JsonNode d2 = objectMapper.readTree(o2.getResponse().getContentAsString()).path("data");
        assertEquals(d1.path("orderCode").asText(), d2.path("orderCode").asText());
        assertEquals(0, new BigDecimal("35000").compareTo(new BigDecimal(d1.path("totalAmount").asText())));

        Integer usages = jdbc.queryForObject("SELECT count(*) FROM voucher_usages WHERE order_id = ?", Integer.class, d1.path("id").asLong());
        assertEquals(1, usages);
    }

    @Test
    void voucherEligibilityDatesLimitsScopesPercentAndNoSideEffectsOnFailure() throws Exception {
        Long hcmBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long hnBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HN-01'", Long.class);
        Long hcmMarket = jdbc.queryForObject("SELECT id FROM markets WHERE code='HCM'", Long.class);
        Long skuCoffee = jdbc.queryForObject("SELECT id FROM product_skus WHERE sku_code='SKU-CF-M'", Long.class); // 45,000
        Long skuTea = jdbc.queryForObject("SELECT id FROM product_skus WHERE sku_code='SKU-TR-M'", Long.class); // 49,000

        // Expired, Inactive, Future, Usage-exhausted, Min-order, Percent+MaxDiscount, Market+Category-scoped
        jdbc.update("""
                INSERT INTO vouchers (code, name, discount_type, discount_value, min_order_value, max_discount, usage_limit, used_count, per_customer_limit, is_active, start_date, end_date)
                VALUES
                ('V_EXP', 'Expired', 'FIXED', 5000, 0, NULL, 10, 0, NULL, true, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '1 day'),
                ('V_INACT', 'Inactive', 'FIXED', 5000, 0, NULL, 10, 0, NULL, false, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '5 days'),
                ('V_FUT', 'Future', 'FIXED', 5000, 0, NULL, 10, 0, NULL, true, CURRENT_TIMESTAMP + INTERVAL '2 days', CURRENT_TIMESTAMP + INTERVAL '10 days'),
                ('V_FULL', 'Exhausted', 'FIXED', 5000, 0, NULL, 1, 1, NULL, true, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '5 days'),
                ('V_MIN100', 'Min 100k', 'FIXED', 10000, 100000, NULL, 10, 0, NULL, true, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '5 days'),
                ('V_PCT20', '20pct max 5k', 'PERCENT', 20, 0, 5000, 10, 0, 1, true, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '5 days'),
                ('V_SCOPE', 'HCM + Coffee', 'FIXED', 7000, 0, NULL, 10, 0, NULL, true, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '5 days')
                """);
        jdbc.update("INSERT INTO voucher_scopes (voucher_code, scope_dimension, market_id) VALUES ('V_SCOPE', 'MARKET', ?)", hcmMarket);
        jdbc.update("INSERT INTO voucher_scopes (voucher_code, scope_dimension, category_id) VALUES ('V_SCOPE', 'CATEGORY', 'ca-phe')");

        for (String badCode : List.of("NOPE_999", "V_EXP", "V_INACT", "V_FUT", "V_FULL", "V_MIN100")) {
            mockMvc.perform(post("/api/v1/orders/quote").contentType(MediaType.APPLICATION_JSON)
                            .content(quoteBody(hcmBranch, skuCoffee, badCode)))
                    .andExpect(status().isBadRequest());
        }

        // Percent capped at max_discount = 5000 -> total 40000
        MvcResult pctRes = mockMvc.perform(post("/api/v1/orders/quote").contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody(hcmBranch, skuCoffee, "V_PCT20")))
                .andExpect(status().isOk()).andReturn();
        assertEquals(0, new BigDecimal("5000").compareTo(
                new BigDecimal(objectMapper.readTree(pctRes.getResponse().getContentAsString()).path("data").path("voucherDiscount").asText())));

        // Market + Category scope: HCM + Coffee PASS; HN + Coffee FAIL; HCM + Tea FAIL
        mockMvc.perform(post("/api/v1/orders/quote").contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody(hcmBranch, skuCoffee, "V_SCOPE")))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/orders/quote").contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody(hnBranch, skuCoffee, "V_SCOPE")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/orders/quote").contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody(hcmBranch, skuTea, "V_SCOPE")))
                .andExpect(status().isBadRequest());

        // Per-customer limit = 1 on V_PCT20: first order succeeds, second fails without creating order
        String orderBody = objectMapper.writeValueAsString(Map.of(
                "branchId", hcmBranch, "channelCode", "ONLINE_WEB", "fulfillmentType", "PICKUP",
                "customerName", "Per Cust", "customerPhone", "0912000222", "voucherCode", "V_PCT20",
                "items", List.of(Map.of("productSkuId", skuCoffee, "quantity", 1))
        ));
        mockMvc.perform(post("/api/v1/orders").contentType(MediaType.APPLICATION_JSON).content(orderBody))
                .andExpect(status().isOk());
        int ordersBefore = jdbc.queryForObject("SELECT count(*) FROM orders", Integer.class);
        mockMvc.perform(post("/api/v1/orders").contentType(MediaType.APPLICATION_JSON).content(orderBody))
                .andExpect(status().isBadRequest());
        int ordersAfter = jdbc.queryForObject("SELECT count(*) FROM orders", Integer.class);
        assertEquals(ordersBefore, ordersAfter);
    }
}
