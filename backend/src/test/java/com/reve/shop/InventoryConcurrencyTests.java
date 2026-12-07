package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class InventoryConcurrencyTests {

    @Autowired private TestRestTemplate rest;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private UserAccountPrincipalService principalService;

    private record Fixture(Long branchId, Long itemId, Long skuId, String suffix) {}

    private Fixture createSyntheticFixture(BigDecimal initialQty) {
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Map<String, Object> refBranch = jdbc.queryForMap(
                "SELECT market_id, province_code, ward_code, street_address, ward_name_snapshot, province_name_snapshot FROM branches WHERE code = 'HCM-01' LIMIT 1"
        );
        Long branchId = jdbc.queryForObject(
                """
                INSERT INTO branches (market_id, code, name, province_code, ward_code, street_address, ward_name_snapshot, province_name_snapshot, opened_at, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE, 'ACTIVE') RETURNING id
                """,
                Long.class, refBranch.get("market_id"), "CONC-" + suffix, "Branch Conc " + suffix,
                refBranch.get("province_code"), refBranch.get("ward_code"), refBranch.get("street_address"),
                refBranch.get("ward_name_snapshot"), refBranch.get("province_name_snapshot")
        );
        Long itemId = jdbc.queryForObject(
                """
                INSERT INTO inventory_items (item_code, name, item_type, base_unit, purchase_unit, track_expiry, default_min_stock, is_active)
                VALUES (?, ?, 'RAW_MATERIAL', 'g', 'kg', true, 1, true) RETURNING id
                """,
                Long.class, "INV-CONC-" + suffix, "Conc Item " + suffix
        );
        jdbc.update(
                "INSERT INTO branch_inventory (branch_id, inventory_item_id, on_hand_qty, reserved_qty, moving_avg_cost, min_stock_threshold) VALUES (?, ?, ?, 0, 100, 1)",
                branchId, itemId, initialQty
        );
        jdbc.update(
                """
                INSERT INTO inventory_batches (branch_id, inventory_item_id, batch_code, received_at, expired_at, initial_qty, remaining_qty, import_unit_cost, status)
                VALUES (?, ?, ?, CURRENT_DATE, '2027-12-31', ?, ?, 100, 'ACTIVE')
                """,
                branchId, itemId, "BATCH-CONC-" + suffix, initialQty, initialQty
        );
        String catSlug = "cat-conc-" + suffix.toLowerCase();
        jdbc.update(
                "INSERT INTO categories (id, slug, name, default_unit, display_order, is_active) VALUES (?, ?, ?, 'ly', 99, true)",
                catSlug, catSlug, "Conc Cat " + suffix
        );
        Long prodId = jdbc.queryForObject(
                """
                INSERT INTO products (category_id, product_code, name, slug, base_unit, status)
                VALUES (?, ?, ?, ?, 'ly', 'ACTIVE') RETURNING id
                """,
                Long.class, catSlug, "PRD-CONC-" + suffix, "Conc Drink " + suffix, "conc-drink-" + suffix.toLowerCase()
        );
        Long skuId = jdbc.queryForObject(
                """
                INSERT INTO product_skus (product_id, sku_code, sku_type, display_label, size_code, is_default, is_active)
                VALUES (?, ?, 'DRINK_SIZE', 'Size M', 'M', true, true) RETURNING id
                """,
                Long.class, prodId, "SKU-CONC-" + suffix
        );
        Long baseBookId = jdbc.queryForObject("SELECT id FROM price_books WHERE scope_type = 'GLOBAL_BASE' ORDER BY id LIMIT 1", Long.class);
        jdbc.update(
                "INSERT INTO price_book_items (price_book_id, item_type, product_sku_id, selling_price) VALUES (?, 'SKU', ?, 45000)",
                baseBookId, skuId
        );
        Long recipeId = jdbc.queryForObject(
                "INSERT INTO recipes (target_type, product_sku_id, version, portion_note, is_active) VALUES ('SKU', ?, 1, '1 unit/cup', true) RETURNING id",
                Long.class, skuId
        );
        jdbc.update(
                "INSERT INTO recipe_items (recipe_id, inventory_item_id, qty_per_portion, waste_factor, option_condition) VALUES (?, ?, 1, 1.0000, 'ALWAYS')",
                recipeId, itemId
        );
        return new Fixture(branchId, itemId, skuId, suffix);
    }

    private void cleanupFixture(Fixture f) {
        UserPrincipal up = principalService.loadByUsernameOrEmail("test.superadmin").orElseThrow();
        String adminToken = jwtService.generateToken(up);
        List<Long> orderIds = jdbc.queryForList("SELECT id FROM orders WHERE branch_id = ? AND order_status <> 'CANCELLED'", Long.class, f.branchId());
        for (Long oid : orderIds) {
            HttpHeaders hdr = new HttpHeaders();
            hdr.setContentType(MediaType.APPLICATION_JSON);
            hdr.setBearerAuth(adminToken);
            rest.exchange("/api/admin/orders/" + oid + "/status", HttpMethod.PATCH,
                    new HttpEntity<>(Map.of("status", "CANCELLED", "note", "Concurrency test cleanup"), hdr), String.class);
        }
    }

    private ResponseEntity<String> postOrder(Long branchId, Long skuId, int qty, String idemKey, String customerName, String phone) throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Idempotency-Key", idemKey);
        Map<String, Object> body = Map.of(
                "branchId", branchId,
                "channelCode", "ONLINE_WEB",
                "fulfillmentType", "PICKUP",
                "paymentMethod", "COD",
                "customerName", customerName,
                "customerPhone", phone,
                "items", List.of(Map.of("productSkuId", skuId, "quantity", qty))
        );
        return rest.postForEntity("/api/v1/orders", new HttpEntity<>(objectMapper.writeValueAsString(body), headers), String.class);
    }

    @Test
    void concurrentCompetingOrdersNeverOversellAcrossFiveIterations() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            for (int iter = 1; iter <= 5; iter++) {
                Fixture f = createSyntheticFixture(new BigDecimal("10.000"));
                try {
                    CyclicBarrier barrier = new CyclicBarrier(2);
                    Callable<ResponseEntity<String>> workerA = () -> {
                        barrier.await(5, TimeUnit.SECONDS);
                        return postOrder(f.branchId(), f.skuId(), 7, "IDEM-A-" + f.suffix(), "Customer A", "0909111001");
                    };
                    Callable<ResponseEntity<String>> workerB = () -> {
                        barrier.await(5, TimeUnit.SECONDS);
                        return postOrder(f.branchId(), f.skuId(), 7, "IDEM-B-" + f.suffix(), "Customer B", "0909111002");
                    };

                    Future<ResponseEntity<String>> futA = pool.submit(workerA);
                    Future<ResponseEntity<String>> futB = pool.submit(workerB);
                    ResponseEntity<String> resA = futA.get(15, TimeUnit.SECONDS);
                    ResponseEntity<String> resB = futB.get(15, TimeUnit.SECONDS);

                    int okCount = (resA.getStatusCode().is2xxSuccessful() ? 1 : 0) + (resB.getStatusCode().is2xxSuccessful() ? 1 : 0);
                    int failCount = (resA.getStatusCode().value() == 400 ? 1 : 0) + (resB.getStatusCode().value() == 400 ? 1 : 0);
                    assertEquals(1, okCount, "Iteration " + iter + " must allow exactly 1 order of 7/10 units");
                    assertEquals(1, failCount, "Iteration " + iter + " must reject the competing order with 400");

                    Integer activeResCount = jdbc.queryForObject(
                            "SELECT count(*) FROM inventory_reservations WHERE branch_id = ? AND status = 'ACTIVE'",
                            Integer.class, f.branchId()
                    );
                    assertEquals(1, activeResCount);

                    BigDecimal reservedQty = jdbc.queryForObject(
                            "SELECT reserved_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?",
                            BigDecimal.class, f.branchId(), f.itemId()
                    );
                    BigDecimal availableQty = jdbc.queryForObject(
                            "SELECT available_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?",
                            BigDecimal.class, f.branchId(), f.itemId()
                    );
                    assertEquals(0, new BigDecimal("7.000").compareTo(reservedQty));
                    assertEquals(0, new BigDecimal("3.000").compareTo(availableQty));
                } finally {
                    cleanupFixture(f);
                }
            }
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void concurrentSameIdempotencyKeyCreatesOnlyOneOrderAndReservation() throws Exception {
        Fixture f = createSyntheticFixture(new BigDecimal("10.000"));
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            String sharedKey = "IDEM-SAME-" + f.suffix();
            CyclicBarrier barrier = new CyclicBarrier(2);
            Callable<ResponseEntity<String>> task = () -> {
                barrier.await(5, TimeUnit.SECONDS);
                return postOrder(f.branchId(), f.skuId(), 4, sharedKey, "Same Customer", "0909222333");
            };
            Future<ResponseEntity<String>> f1 = pool.submit(task);
            Future<ResponseEntity<String>> f2 = pool.submit(task);
            ResponseEntity<String> r1 = f1.get(15, TimeUnit.SECONDS);
            ResponseEntity<String> r2 = f2.get(15, TimeUnit.SECONDS);

            assertTrue(r1.getStatusCode().is2xxSuccessful());
            assertTrue(r2.getStatusCode().is2xxSuccessful());

            JsonNode d1 = objectMapper.readTree(r1.getBody()).path("data");
            JsonNode d2 = objectMapper.readTree(r2.getBody()).path("data");
            assertEquals(d1.path("id").asLong(), d2.path("id").asLong());
            assertEquals(d1.path("orderCode").asText(), d2.path("orderCode").asText());

            Integer orderCount = jdbc.queryForObject("SELECT count(*) FROM orders WHERE branch_id = ?", Integer.class, f.branchId());
            Integer resCount = jdbc.queryForObject("SELECT count(*) FROM inventory_reservations WHERE branch_id = ? AND status = 'ACTIVE'", Integer.class, f.branchId());
            BigDecimal reservedQty = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?", BigDecimal.class, f.branchId(), f.itemId());
            assertEquals(1, orderCount);
            assertEquals(1, resCount);
            assertEquals(0, new BigDecimal("4.000").compareTo(reservedQty));
        } finally {
            pool.shutdownNow();
            cleanupFixture(f);
        }
    }

    @Test
    void boundaryStockCasesExactZeroAndRollback() throws Exception {
        Fixture f = createSyntheticFixture(new BigDecimal("10.000"));
        try {
            // Exceeds available (11 > 10) -> 400, no reservation
            ResponseEntity<String> over = postOrder(f.branchId(), f.skuId(), 11, "IDEM-OVER-" + f.suffix(), "Over", "0909333001");
            assertEquals(400, over.getStatusCode().value());

            // Exact available (10 == 10) -> 201, available = 0
            ResponseEntity<String> exact = postOrder(f.branchId(), f.skuId(), 10, "IDEM-EXACT-" + f.suffix(), "Exact", "0909333002");
            assertTrue(exact.getStatusCode().is2xxSuccessful());
            BigDecimal availZero = jdbc.queryForObject("SELECT available_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?", BigDecimal.class, f.branchId(), f.itemId());
            assertEquals(0, BigDecimal.ZERO.compareTo(availZero));

            // Zero available (1 > 0) -> 400
            ResponseEntity<String> zero = postOrder(f.branchId(), f.skuId(), 1, "IDEM-ZERO-" + f.suffix(), "Zero", "0909333003");
            assertEquals(400, zero.getStatusCode().value());
        } finally {
            cleanupFixture(f);
        }
        // After cleanup cancellation, reserved_qty must be 0
        BigDecimal reservedAfterCleanup = jdbc.queryForObject("SELECT reserved_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ?", BigDecimal.class, f.branchId(), f.itemId());
        assertEquals(0, BigDecimal.ZERO.compareTo(reservedAfterCleanup));
    }
}
