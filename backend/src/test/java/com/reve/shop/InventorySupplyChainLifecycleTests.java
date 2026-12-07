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
class InventorySupplyChainLifecycleTests {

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
    void inventoryItemUnitConversionAndRecipeBom() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        // Reject negative defaultMinStock
        mockMvc.perform(post("/api/admin/inventory/items")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "itemCode", "INV-NEG-" + suffix,
                                "name", "Bad Item",
                                "itemType", "RAW_MATERIAL",
                                "baseUnit", "g",
                                "purchaseUnit", "kg",
                                "defaultMinStock", -5
                        ))))
                .andExpect(status().isBadRequest());

        // Create synthetic inventory item with kg -> g conversion (1000)
        MvcResult itemRes = mockMvc.perform(post("/api/admin/inventory/items")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "itemCode", "INV-" + suffix,
                                "name", "Matcha Synthetic " + suffix,
                                "itemType", "RAW_MATERIAL",
                                "baseUnit", "g",
                                "purchaseUnit", "kg",
                                "conversionFactor", 1000,
                                "defaultMinStock", 50
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long itemId = objectMapper.readTree(itemRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        assertTrue(itemId > 0);

        mockMvc.perform(put("/api/admin/inventory/items/" + itemId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("defaultMinStock", 80))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.default_min_stock").value(80.0));

        // Create synthetic category, product, SKU, and recipe BOM
        String catSlug = "cat-bom-" + suffix.toLowerCase();
        mockMvc.perform(post("/api/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("slug", catSlug, "name", "BOM Cat " + suffix, "defaultUnit", "ly"))))
                .andExpect(status().isOk());

        MvcResult prodRes = mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productCode", "PRD-BOM-" + suffix,
                                "name", "Matcha Latte " + suffix,
                                "slug", "matcha-latte-" + suffix.toLowerCase(),
                                "categoryId", catSlug
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Long productId = objectMapper.readTree(prodRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        MvcResult skuRes = mockMvc.perform(post("/api/admin/products/" + productId + "/skus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "skuCode", "SKU-BOM-" + suffix,
                                "skuType", "DRINK_SIZE",
                                "displayLabel", "Size M",
                                "sizeCode", "M",
                                "isDefault", true
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Long skuId = objectMapper.readTree(skuRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/admin/inventory/recipes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetType", "SKU",
                                "productSkuId", skuId,
                                "portionNote", "Size M 15g",
                                "items", List.of(Map.of("inventoryItemId", itemId, "qtyPerPortion", 15, "wasteFactor", 1.1))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andExpect(jsonPath("$.data.version").value(1));

        mockMvc.perform(get("/api/admin/inventory/recipes")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.sku_code=='SKU-BOM-" + suffix + "')].qty_per_portion").exists());
    }

    @Test
    void supplierProcurementAndGoodsReceivingLifecycle() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        Long hcm1 = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long itemCf = jdbc.queryForObject("SELECT id FROM inventory_items WHERE item_code='ITEM-CF'", Long.class);

        // Create supplier, update, toggle status
        MvcResult supRes = mockMvc.perform(post("/api/admin/suppliers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "SUP-" + suffix,
                                "name", "NCC Synthetic " + suffix,
                                "email", "supplier-" + suffix.toLowerCase() + "@example.invalid"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long supId = objectMapper.readTree(supRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(put("/api/admin/suppliers/" + supId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("contactName", "Nguyễn QA"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.contact_name").value("Nguyễn QA"));

        // Create PO: 2 kg @ 350,000 VND/kg with conversionFactor 1000 => 2000 g @ 350 VND/g
        MvcResult poRes = mockMvc.perform(post("/api/admin/purchase-orders")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm1,
                                "supplierId", supId,
                                "note", "PO E2E " + suffix,
                                "items", List.of(Map.of(
                                        "inventoryItemId", itemCf,
                                        "purchaseUnit", "kg",
                                        "conversionFactor", 1000,
                                        "qtyOrdered", 2,
                                        "unitPricePurchase", 350000,
                                        "expiredAt", "2027-06-30"
                                ))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andExpect(jsonPath("$.data.status").value("ORDERED"))
                .andReturn();
        Long poId = objectMapper.readTree(poRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Deleting referenced supplier must return 409 Conflict
        mockMvc.perform(delete("/api/admin/suppliers/" + supId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());

        BigDecimal beforeOnHand = jdbc.queryForObject(
                "SELECT on_hand_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?",
                BigDecimal.class, hcm1, itemCf
        );

        // Receive PO
        mockMvc.perform(post("/api/admin/purchase-orders/" + poId + "/receive")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("RECEIVED"));

        BigDecimal afterOnHand = jdbc.queryForObject(
                "SELECT on_hand_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?",
                BigDecimal.class, hcm1, itemCf
        );
        assertEquals(0, beforeOnHand.add(new BigDecimal("2000")).compareTo(afterOnHand));

        // Duplicate receive must fail with 409 Conflict
        mockMvc.perform(post("/api/admin/purchase-orders/" + poId + "/receive")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict());
    }

    @Test
    void batchExpirationTransferAuditAndWaste() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        Long hcm1 = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long hcm2 = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-02'", Long.class);
        Long itemCf = jdbc.queryForObject("SELECT id FROM inventory_items WHERE item_code='ITEM-CF'", Long.class);
        Long expBatchId = jdbc.queryForObject(
                "SELECT id FROM inventory_batches WHERE branch_id = ? AND inventory_item_id = ? AND expired_at < CURRENT_DATE AND remaining_qty > 0 LIMIT 1",
                Long.class, hcm1, itemCf
        );

        // Dispose expired batch (100g)
        mockMvc.perform(post("/api/admin/inventory/batches/" + expBatchId + "/dispose")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Hủy lô hết hạn"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DISPOSED"));

        // Inter-branch transfer 50g from HCM-01 to HCM-02
        BigDecimal srcBefore = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        BigDecimal dstBefore = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm2, itemCf);

        MvcResult trfRes = mockMvc.perform(post("/api/admin/inventory/transfers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fromBranchId", hcm1,
                                "toBranchId", hcm2,
                                "note", "Transfer E2E",
                                "items", List.of(Map.of("inventoryItemId", itemCf, "quantity", 50))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_TRANSIT"))
                .andReturn();
        Long trfId = objectMapper.readTree(trfRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(patch("/api/admin/inventory/transfers/" + trfId + "/complete")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        BigDecimal srcAfter = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        BigDecimal dstAfter = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm2, itemCf);
        assertEquals(0, srcBefore.subtract(new BigDecimal("50")).compareTo(srcAfter));
        assertEquals(0, dstBefore.add(new BigDecimal("50")).compareTo(dstAfter));

        // Audit stock (+10g)
        mockMvc.perform(post("/api/admin/inventory/audit")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm2,
                                "inventoryItemId", itemCf,
                                "actualQty", dstAfter.add(new BigDecimal("10")),
                                "note", "Kiểm kê định kỳ"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.difference").value(10.0));
    }

    @Test
    void orderInventoryLifecycleAndCogsTraceability() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        Long hcm1 = jdbc.queryForObject("SELECT id FROM branches WHERE code='HCM-01'", Long.class);
        Long skuCfM = jdbc.queryForObject("SELECT id FROM product_skus WHERE sku_code='SKU-CF-M'", Long.class);
        Long itemCf = jdbc.queryForObject("SELECT id FROM inventory_items WHERE item_code='ITEM-CF'", Long.class);

        BigDecimal initOnHand = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        BigDecimal initReserved = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);

        // 1. Quote does not mutate stock
        mockMvc.perform(post("/api/v1/orders/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm1,
                                "channelCode", "ONLINE_WEB",
                                "fulfillmentType", "PICKUP",
                                "items", List.of(Map.of("productSkuId", skuCfM, "quantity", 2))
                        ))))
                .andExpect(status().isOk());
        BigDecimal afterQuoteReserved = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        assertEquals(0, initReserved.compareTo(afterQuoteReserved));

        // 2. Insufficient stock (1000 cups * 20g = 20,000g > 880g usable) fails 400 with no mutation
        mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", "IDEM-INSUFF-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm1,
                                "channelCode", "ONLINE_WEB",
                                "fulfillmentType", "PICKUP",
                                "paymentMethod", "COD",
                                "customerName", "Test Customer",
                                "customerPhone", "0909000111",
                                "items", List.of(Map.of("productSkuId", skuCfM, "quantity", 1000))
                        ))))
                .andExpect(status().isBadRequest());

        // 3. Valid order (2 cups * 20g = 40g reserved) -> PREPARING -> COMPLETED
        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", "IDEM-LIFE-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm1,
                                "channelCode", "ONLINE_WEB",
                                "fulfillmentType", "PICKUP",
                                "paymentMethod", "COD",
                                "customerName", "Test Customer",
                                "customerPhone", "0909000111",
                                "items", List.of(Map.of("productSkuId", skuCfM, "quantity", 2))
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode ord = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data");
        Long orderId = ord.path("id").asLong();
        BigDecimal recordedCogs = jdbc.queryForObject("SELECT total_cogs_amount FROM orders WHERE id = ?", BigDecimal.class, orderId);
        assertNotNull(recordedCogs);
        assertTrue(recordedCogs.compareTo(BigDecimal.ZERO) > 0);

        BigDecimal reservedAfterCreate = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        assertEquals(0, initReserved.add(new BigDecimal("40")).compareTo(reservedAfterCreate));

        // Transition to PREPARING (consumes 40g, logs SALE_EXPORT)
        mockMvc.perform(patch("/api/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "PREPARING", "note", "Pha chế"))))
                .andExpect(status().isOk());

        BigDecimal onHandAfterPrep = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        assertEquals(0, initOnHand.subtract(new BigDecimal("40")).compareTo(onHandAfterPrep));

        // Transition to COMPLETED (must NOT double-deduct!)
        mockMvc.perform(patch("/api/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED", "note", "Hoàn tất"))))
                .andExpect(status().isOk());

        BigDecimal onHandAfterComp = jdbc.queryForObject("SELECT on_hand_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        assertEquals(0, onHandAfterPrep.compareTo(onHandAfterComp));

        BigDecimal consumedCost = jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_cost), 0) FROM inventory_transactions WHERE ref_type='ORDER' AND ref_id=? AND txn_type='SALE_EXPORT'",
                BigDecimal.class, orderId
        );
        assertTrue(recordedCogs.subtract(consumedCost).abs().compareTo(new BigDecimal("0.05")) <= 0,
                "Recorded COGS " + recordedCogs + " vs consumed " + consumedCost);

        // 4. Order cancelled before consumption releases reservation cleanly
        MvcResult cancelOrdRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Idempotency-Key", "IDEM-CANC-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "branchId", hcm1,
                                "channelCode", "ONLINE_WEB",
                                "fulfillmentType", "PICKUP",
                                "paymentMethod", "COD",
                                "customerName", "Test Cancel",
                                "customerPhone", "0909000222",
                                "items", List.of(Map.of("productSkuId", skuCfM, "quantity", 1))
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Long cancelOrderId = objectMapper.readTree(cancelOrdRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        mockMvc.perform(patch("/api/admin/orders/" + cancelOrderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "CANCELLED", "note", "Hủy trước pha chế"))))
                .andExpect(status().isOk());
        BigDecimal reservedAfterCancel = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id=? AND inventory_item_id=?", BigDecimal.class, hcm1, itemCf);
        assertEquals(0, initReserved.compareTo(reservedAfterCancel));
    }

    @Test
    void dssAlertsAndRbacScopeIsolation() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String baristaToken = tokenFor("test.barista");

        mockMvc.perform(get("/api/admin/dss/findings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.branch_code=='HCM-01' && @.item_code=='ITEM-CF')].expired_value").exists());

        mockMvc.perform(get("/api/admin/dss/actions")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lowStockAlerts").isArray())
                .andExpect(jsonPath("$.data.expiredAlerts").isArray());

        // Barista cannot mutate inventory
        mockMvc.perform(post("/api/admin/inventory/items")
                        .header("Authorization", "Bearer " + baristaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("itemCode", "DENY-1", "name", "Denied"))))
                .andExpect(status().isForbidden());
    }
}
