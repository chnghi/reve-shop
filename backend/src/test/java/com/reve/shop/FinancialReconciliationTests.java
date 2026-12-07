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
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class FinancialReconciliationTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private UserAccountPrincipalService principalService;

    private String superAdminToken() {
        UserPrincipal up = principalService.loadByUsernameOrEmail("test.superadmin").orElseThrow();
        return jwtService.generateToken(up);
    }

    @Test
    void crossModulePnlDashboardBenchmarkAndDssReconciliation() throws Exception {
        Long hcmBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long hcmMarket = jdbc.queryForObject("SELECT id FROM markets WHERE code='HCM'", Long.class);
        Long hnBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HN-01'", Long.class);
        Long hnMarket = jdbc.queryForObject("SELECT id FROM markets WHERE code='HN'", Long.class);
        Long channelId = jdbc.queryForObject("SELECT id FROM sales_channels WHERE code='ONLINE_WEB'", Long.class);

        // Clean any prior smoke orders inside rollback-protected transaction
        jdbc.update("DELETE FROM order_payments");
        jdbc.update("DELETE FROM order_status_history");
        jdbc.update("DELETE FROM order_discounts");
        jdbc.update("DELETE FROM voucher_usages");
        jdbc.update("DELETE FROM order_item_toppings");
        jdbc.update("DELETE FROM order_items");
        jdbc.update("DELETE FROM inventory_reservations");
        jdbc.update("DELETE FROM orders");
        jdbc.update("DELETE FROM operating_expenses");

        // Deterministic dataset (all created_at = '2026-11-15T10:00:00+07:00'):
        // 1. Completed & Paid (HCM): total=108000, pre_tax=100000, tax=8000, cogs=35000
        // 2. Pending & Unpaid (HCM): total=54000, pre_tax=50000, tax=4000, cogs=0
        // 3. Cancelled (HCM): total=54000, pre_tax=50000, tax=4000, cogs=0
        // 4. Fully Refunded (HCM): total=108000, refunded=108000, pre_tax=100000, tax=8000, order_status=COMPLETED, payment_status=REFUNDED, cogs=35000
        // 5. Partially Refunded (HCM): total=108000, refunded=54000, pre_tax=100000, tax=8000, order_status=COMPLETED, payment_status=PARTIALLY_REFUNDED, cogs=35000
        // 6. Fully Returned (HN): total=108000, returned=108000, pre_tax=100000, tax=8000, order_status=COMPLETED, payment_status=PAID, cogs=35000
        // 7. Zero-value order (HN): total=0, pre_tax=0, tax=0, order_status=COMPLETED, payment_status=PAID, cogs=0
        String ts = "2026-11-15T10:00:00+07:00";
        jdbc.update(
                """
                INSERT INTO orders (order_code, branch_id, market_id, channel_id, fulfillment_type,
                    order_status, payment_status, subtotal_amount, pre_tax_amount, tax_amount, total_amount,
                    paid_amount, refunded_amount, returned_amount, total_cogs_amount, cancel_reason, created_at)
                VALUES
                ('REC-1', ?, ?, ?, 'STORE_PICKUP', 'COMPLETED', 'PAID', 108000, 100000, 8000, 108000, 108000, 0, 0, 35000, NULL, ?::timestamptz),
                ('REC-2', ?, ?, ?, 'STORE_PICKUP', 'PENDING_CONFIRM', 'UNPAID', 54000, 50000, 4000, 54000, 0, 0, 0, 0, NULL, ?::timestamptz),
                ('REC-3', ?, ?, ?, 'STORE_PICKUP', 'CANCELLED', 'UNPAID', 54000, 50000, 4000, 54000, 0, 0, 0, 0, 'Khách hủy test', ?::timestamptz),
                ('REC-4', ?, ?, ?, 'STORE_PICKUP', 'COMPLETED', 'REFUNDED', 108000, 100000, 8000, 108000, 108000, 108000, 0, 35000, NULL, ?::timestamptz),
                ('REC-5', ?, ?, ?, 'STORE_PICKUP', 'COMPLETED', 'PARTIALLY_REFUNDED', 108000, 100000, 8000, 108000, 108000, 54000, 0, 35000, NULL, ?::timestamptz),
                ('REC-6', ?, ?, ?, 'STORE_PICKUP', 'COMPLETED', 'PAID', 108000, 100000, 8000, 108000, 108000, 0, 108000, 35000, NULL, ?::timestamptz),
                ('REC-7', ?, ?, ?, 'STORE_PICKUP', 'COMPLETED', 'PAID', 0, 0, 0, 0, 0, 0, 0, 0, NULL, ?::timestamptz)
                """,
                hcmBranch, hcmMarket, channelId, ts,
                hcmBranch, hcmMarket, channelId, ts,
                hcmBranch, hcmMarket, channelId, ts,
                hcmBranch, hcmMarket, channelId, ts,
                hcmBranch, hcmMarket, channelId, ts,
                hnBranch, hnMarket, channelId, ts,
                hnBranch, hnMarket, channelId, ts
        );

        Long expCatId = jdbc.queryForObject(
                "INSERT INTO expense_categories (code, name, expense_group, default_cost_nature) VALUES ('REC-EXP','Chi phí Test','UTILITIES','DIRECT_STORE') ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name RETURNING id",
                Long.class
        );
        jdbc.update(
                """
                INSERT INTO operating_expenses (expense_code, category_id, cost_nature, market_id, branch_id, expense_month, incurred_date, amount, approval_status)
                VALUES
                ('OPEX-APP-IN', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-15', 10000, 'APPROVED'),
                ('OPEX-DRAFT-IN', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-15', 5000, 'DRAFT'),
                ('OPEX-REJ-IN', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-15', 3000, 'REJECTED'),
                ('OPEX-APP-OUT', ?, 'DIRECT_STORE', ?, ?, '2026-10-01', '2026-10-01', 20000, 'APPROVED')
                """,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch
        );

        String token = superAdminToken();

        // 1. PnL (2026-11-01..2026-11-30)
        JsonNode pnl = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/pnl?from=2026-11-01&to=2026-11-30")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");

        // Independent expectations under approved REVE-FIN-POLICY:
        // gross_revenue (excl CANCELLED) = 108k(REC1) + 54k(REC2) + 108k(REC4) + 108k(REC5) + 108k(REC6) + 0(REC7) = 486,000
        // net_revenue (COMPLETED & settled) = 108k(REC1) + 0(REC2 unpaid) + 0(REC3 cancelled) + 0(REC4) + 54k(REC5) + 0(REC6) = 162,000
        // pre_tax_revenue = 100k + 50k = 150,000
        // vat_collected = 8k + 4k = 12,000
        // refunds_and_returns = 108k + 54k + 108k = 270,000
        // cogs (unified COMPLETED across PnL/BI/Benchmark/Export) = 35k(REC1) + 35k(REC4) + 35k(REC5) + 35k(REC6) = 140,000
        // opex (APPROVED in Nov) = 10,000
        assertEquals(0, new BigDecimal("486000").compareTo(new BigDecimal(pnl.path("gross_revenue").asText())));
        assertEquals(0, new BigDecimal("540000").compareTo(new BigDecimal(pnl.path("gross_order_value").asText())));
        assertEquals(0, new BigDecimal("162000").compareTo(new BigDecimal(pnl.path("net_revenue").asText())));
        assertEquals(0, new BigDecimal("150000").compareTo(new BigDecimal(pnl.path("pre_tax_revenue").asText())));
        assertEquals(0, new BigDecimal("12000").compareTo(new BigDecimal(pnl.path("vat_collected").asText())));
        assertEquals(0, new BigDecimal("270000").compareTo(new BigDecimal(pnl.path("refunds_and_returns").asText())));
        assertEquals(0, new BigDecimal("140000").compareTo(new BigDecimal(pnl.path("cogs").asText())));
        assertEquals(0, new BigDecimal("10000").compareTo(new BigDecimal(pnl.path("opex").asText())));
        assertEquals(0, new BigDecimal("54000").compareTo(new BigDecimal(pnl.path("pending_unpaid_amount").asText())));

        // 2. BI Dashboard (same date range) - unified with PnL:
        JsonNode biData = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/bi/dashboard?from=2026-11-01&to=2026-11-30")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        JsonNode bi = biData.path("kpi");
        assertEquals(0, new BigDecimal("12000").compareTo(new BigDecimal(bi.path("vat_amount").asText())));
        assertEquals(0, new BigDecimal("162000").compareTo(new BigDecimal(bi.path("net_revenue").asText())));
        assertEquals(0, new BigDecimal("162000").compareTo(new BigDecimal(bi.path("total_refunded").asText())));
        assertEquals(0, new BigDecimal("108000").compareTo(new BigDecimal(bi.path("total_returned").asText())));
        assertEquals(0, new BigDecimal("270000").compareTo(new BigDecimal(bi.path("refunds_and_returns").asText())));
        assertEquals(0, new BigDecimal("140000").compareTo(new BigDecimal(bi.path("total_cogs").asText())));

        BigDecimal branchSum = BigDecimal.ZERO;
        for (JsonNode br : biData.path("byBranch")) {
            branchSum = branchSum.add(new BigDecimal(br.path("net_revenue").asText()));
        }
        assertEquals(0, new BigDecimal("162000").compareTo(branchSum));
        BigDecimal channelSum = BigDecimal.ZERO;
        for (JsonNode ch : biData.path("byChannel")) {
            channelSum = channelSum.add(new BigDecimal(ch.path("net_revenue").asText()));
        }
        assertEquals(0, new BigDecimal("162000").compareTo(channelSum));

        // 3. Branch Benchmark (same date range) - OPEX, net_revenue, and COGS aligned with PnL & BI
        JsonNode benchBranches = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/benchmark?from=2026-11-01&to=2026-11-30")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data").path("branches");
        JsonNode hcmRow = null;
        BigDecimal benchNetSum = BigDecimal.ZERO;
        BigDecimal benchCogsSum = BigDecimal.ZERO;
        for (JsonNode b : benchBranches) {
            if ("HCM-01".equals(b.path("branch_code").asText())) hcmRow = b;
            benchNetSum = benchNetSum.add(new BigDecimal(b.path("net_revenue").asText()));
            benchCogsSum = benchCogsSum.add(new BigDecimal(b.path("cogs").asText()));
        }
        assertNotNull(hcmRow);
        assertEquals(0, new BigDecimal("10000").compareTo(new BigDecimal(hcmRow.path("total_opex").asText())));
        assertEquals(0, new BigDecimal("162000").compareTo(benchNetSum));
        assertEquals(0, new BigDecimal("140000").compareTo(benchCogsSum));

        // 3b. BI Export CSV (same date range) - COGS & net_revenue match PnL & BI Dashboard
        String csv = mockMvc.perform(get("/api/admin/bi/reports/export?from=2026-11-01&to=2026-11-30")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(csv.contains("HCM-01"));
        assertTrue(csv.contains("162000.00") || csv.contains("162000"));
        assertTrue(csv.contains("105000.00") || csv.contains("105000"));

        // 4. DSS Break-Even Simulator (FIN-05 fixed): avgPrice <= avgVarCost returns feasible=false & null breakEvenUnits
        JsonNode sim = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":1000000,\"avgPrice\":20000,\"avgVarCost\":25000}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertFalse(sim.path("feasible").asBoolean());
        assertEquals("NO_BREAK_EVEN_NON_POSITIVE_MARGIN", sim.path("reason").asText());
        assertEquals(0, new BigDecimal("-5000").compareTo(new BigDecimal(sim.path("unitContributionMargin").asText())));
        assertTrue(sim.path("breakEvenUnits").isNull());
        assertTrue(sim.path("breakEvenRevenue").isNull());
    }

    @Test
    void benchmarkOpexRespectsDateFiltersScopesAndStatuses() throws Exception {
        Long hcmBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long hcmMarket = jdbc.queryForObject("SELECT id FROM markets WHERE code='HCM'", Long.class);
        Long hnBranch = jdbc.queryForObject("SELECT id FROM branches WHERE code='HN-01'", Long.class);
        Long hnMarket = jdbc.queryForObject("SELECT id FROM markets WHERE code='HN'", Long.class);

        jdbc.update("DELETE FROM order_payments");
        jdbc.update("DELETE FROM order_status_history");
        jdbc.update("DELETE FROM order_discounts");
        jdbc.update("DELETE FROM voucher_usages");
        jdbc.update("DELETE FROM order_item_toppings");
        jdbc.update("DELETE FROM order_items");
        jdbc.update("DELETE FROM inventory_reservations");
        jdbc.update("DELETE FROM orders");
        jdbc.update("DELETE FROM operating_expenses");

        Long expCatId = jdbc.queryForObject(
                "INSERT INTO expense_categories (code, name, expense_group, default_cost_nature) VALUES ('REC-EXP','Chi phí Test','UTILITIES','DIRECT_STORE') ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name RETURNING id",
                Long.class
        );
        jdbc.update(
                """
                INSERT INTO operating_expenses (expense_code, category_id, cost_nature, market_id, branch_id, expense_month, incurred_date, amount, approval_status)
                VALUES
                ('OPX-1', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-01', 12000, 'APPROVED'),
                ('OPX-2', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-30', 8000, 'APPROVED'),
                ('OPX-3', ?, 'DIRECT_STORE', ?, ?, '2026-10-01', '2026-10-31', 50000, 'APPROVED'),
                ('OPX-4', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-15', 7000, 'DRAFT'),
                ('OPX-5', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-15', 4000, 'REJECTED'),
                ('OPX-6', ?, 'DIRECT_STORE', ?, ?, '2026-11-01', '2026-11-20', 15000, 'APPROVED')
                """,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hcmMarket, hcmBranch,
                expCatId, hnMarket, hnBranch
        );

        String token = superAdminToken();

        // In-period Nov 2026 (inclusive boundaries 11-01 & 11-30): HCM-01=20000, HN-01=15000, PnL=35000
        JsonNode novBench = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/benchmark?from=2026-11-01&to=2026-11-30")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data").path("branches");
        BigDecimal hcmNov = BigDecimal.ZERO;
        BigDecimal hnNov = BigDecimal.ZERO;
        BigDecimal totalNov = BigDecimal.ZERO;
        for (JsonNode b : novBench) {
            BigDecimal opex = new BigDecimal(b.path("total_opex").asText());
            totalNov = totalNov.add(opex);
            if ("HCM-01".equals(b.path("branch_code").asText())) hcmNov = opex;
            if ("HN-01".equals(b.path("branch_code").asText())) hnNov = opex;
        }
        assertEquals(0, new BigDecimal("20000").compareTo(hcmNov));
        assertEquals(0, new BigDecimal("15000").compareTo(hnNov));
        JsonNode novPnl = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/pnl?from=2026-11-01&to=2026-11-30")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertEquals(0, totalNov.compareTo(new BigDecimal(novPnl.path("opex").asText())));

        // Empty period (2026-12-01..2026-12-31) -> 0
        JsonNode decBench = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/benchmark?from=2026-12-01&to=2026-12-31")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data").path("branches");
        for (JsonNode b : decBench) {
            assertEquals(0, BigDecimal.ZERO.compareTo(new BigDecimal(b.path("total_opex").asText())));
        }

        // Missing from/to -> includes Oct 50,000 + Nov 35,000 = 85,000
        JsonNode allBench = objectMapper.readTree(
                mockMvc.perform(get("/api/admin/finance/benchmark")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data").path("branches");
        BigDecimal totalAll = BigDecimal.ZERO;
        for (JsonNode b : allBench) {
            totalAll = totalAll.add(new BigDecimal(b.path("total_opex").asText()));
        }
        assertEquals(0, new BigDecimal("85000").compareTo(totalAll));
    }

    @Test
    void dssSimulateValidationBoundariesAndDecimalPrecision() throws Exception {
        String token = superAdminToken();

        // 1. Positive margin: ceil(50,000,000 / 33,000) = 1516, revenue = 1516 * 55000 = 83,380,000
        JsonNode pos = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":50000000,\"avgPrice\":55000,\"avgVarCost\":22000}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertTrue(pos.path("feasible").asBoolean());
        assertEquals(1516L, pos.path("breakEvenUnits").asLong());
        assertEquals(0, new BigDecimal("83380000").compareTo(new BigDecimal(pos.path("breakEvenRevenue").asText())));

        // 2. Fractional margin < 1 (0.25): ceil(100 / 0.25) = 400
        JsonNode frac = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":100,\"avgPrice\":10.25,\"avgVarCost\":10.00}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertTrue(frac.path("feasible").asBoolean());
        assertEquals(400L, frac.path("breakEvenUnits").asLong());
        assertEquals(0, new BigDecimal("0.25").compareTo(new BigDecimal(frac.path("unitContributionMargin").asText())));

        // 3. Equal price and varCost -> infeasible
        JsonNode zeroMargin = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":100000,\"avgPrice\":25000,\"avgVarCost\":25000}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertFalse(zeroMargin.path("feasible").asBoolean());
        assertTrue(zeroMargin.path("breakEvenUnits").isNull());

        // 4. fixedCost = 0 with negative margin -> infeasible (never recommend selling at a loss)
        JsonNode zeroFixedNeg = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":0,\"avgPrice\":20000,\"avgVarCost\":25000}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertFalse(zeroFixedNeg.path("feasible").asBoolean());

        // 5. fixedCost = 0 with positive margin -> feasible, 0 units
        JsonNode zeroFixedPos = objectMapper.readTree(
                mockMvc.perform(post("/api/admin/dss/simulate")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"fixedCost\":0,\"avgPrice\":30000,\"avgVarCost\":20000}"))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).path("data");
        assertTrue(zeroFixedPos.path("feasible").asBoolean());
        assertEquals(0L, zeroFixedPos.path("breakEvenUnits").asLong());

        // 6. Negative & null inputs -> 400
        mockMvc.perform(post("/api/admin/dss/simulate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fixedCost\":-1,\"avgPrice\":30000,\"avgVarCost\":20000}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/admin/dss/simulate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fixedCost\":null,\"avgPrice\":30000,\"avgVarCost\":20000}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/admin/dss/simulate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fixedCost\":1e25,\"avgPrice\":10.0001,\"avgVarCost\":10.0000}"))
                .andExpect(status().isBadRequest());
    }
}
