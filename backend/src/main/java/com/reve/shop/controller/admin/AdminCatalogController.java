package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminCatalogController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;

    public AdminCatalogController(JdbcTemplate jdbc, ScopeContext scopeContext) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<Map<String, Object>>> listProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("CATALOG.VIEW");
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            where.append(" AND (c.slug = ? OR c.id::text = ? OR p.category_id::text = ?)");
            params.add(category.trim());
            params.add(category.trim());
            params.add(category.trim());
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            where.append(" AND p.status = ?");
            params.add(status.trim().toUpperCase());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (p.name ILIKE ? OR p.product_code ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
        }
        Long total = jdbc.queryForObject(
                "SELECT count(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id" + where,
                Long.class, params.toArray()
        );
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT p.*, c.name AS category_name,
                       (SELECT count(*) FROM product_skus ps WHERE ps.product_id = p.id) AS sku_count
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                """ + where + " ORDER BY p.id ASC LIMIT ? OFFSET ?",
                qParams.toArray()
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @PostMapping("/products")
    public ApiResponse<Map<String, Object>> createProduct(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.CREATE");
        String code = String.valueOf(body.getOrDefault("productCode", "PRD-" + System.currentTimeMillis())).trim();
        String name = String.valueOf(body.get("name")).trim();
        String slug = String.valueOf(body.getOrDefault("slug", code.toLowerCase())).trim();
        String categoryId = String.valueOf(body.get("categoryId")).trim();
        String baseUnit = String.valueOf(body.getOrDefault("baseUnit", "ly")).trim();
        if (baseUnit.isEmpty()) baseUnit = "ly";
        String image = body.get("image") == null ? null : String.valueOf(body.get("image"));
        String desc = body.get("description") == null ? null : String.valueOf(body.get("description"));
        Long id = jdbc.queryForObject(
                """
                INSERT INTO products (product_code, name, slug, category_id, base_unit, image, description, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE') RETURNING id
                """,
                Long.class, code, name, slug, categoryId, baseUnit, image, desc
        );
        return ApiResponse.created(Map.of("id", id, "productCode", code, "name", name, "slug", slug, "categoryId", categoryId));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<Map<String, Object>> updateProduct(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        int updated = jdbc.update(
                """
                UPDATE products
                SET name = COALESCE(?, name),
                    description = COALESCE(?, description),
                    status = COALESCE(?, status)
                WHERE id = ?
                """,
                body.get("name"), body.get("description"), body.get("status"), id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy sản phẩm #" + id);
        return ApiResponse.ok(Map.of("id", id, "updated", true));
    }

    @GetMapping("/categories")
    public ApiResponse<List<Map<String, Object>>> listCategories() {
        scopeContext.requirePermission("CATALOG.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM categories ORDER BY display_order, id"));
    }

    @GetMapping("/combos")
    public ApiResponse<List<Map<String, Object>>> listCombos() {
        scopeContext.requirePermission("CATALOG.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM combos ORDER BY display_order, id"));
    }

    @PatchMapping("/combos/{id}/status")
    public ApiResponse<Map<String, Object>> toggleComboStatus(@PathVariable Long id) {
        scopeContext.requirePermission("CATALOG.EDIT");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, is_active FROM combos WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy combo #" + id);
        boolean next = !Boolean.TRUE.equals(rows.get(0).get("is_active"));
        jdbc.update("UPDATE combos SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", next, id);
        return ApiResponse.ok(Map.of("id", id, "isActive", next));
    }

    @GetMapping("/toppings")
    public ApiResponse<List<Map<String, Object>>> listToppings() {
        scopeContext.requirePermission("CATALOG.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM toppings ORDER BY name"));
    }

    @GetMapping("/pricing/books")
    public ApiResponse<List<Map<String, Object>>> listPriceBooks(
            @RequestParam(required = false) String market
    ) {
        scopeContext.requirePermission("PRICING.VIEW");
        StringBuilder sql = new StringBuilder(
                """
                SELECT pb.*, m.code AS market_code, sc.code AS channel_code,
                       (SELECT count(*) FROM price_book_items pbi WHERE pbi.price_book_id = pb.id) AS item_count
                FROM price_books pb
                LEFT JOIN markets m ON m.id = pb.market_id
                LEFT JOIN sales_channels sc ON sc.id = pb.channel_id
                WHERE 1=1
                """
        );
        List<Object> params = new ArrayList<>();
        if (market != null && !market.isBlank() && !"ALL".equalsIgnoreCase(market)) {
            sql.append(" AND m.code = ?");
            params.add(market.trim());
        }
        sql.append(" ORDER BY pb.priority DESC, pb.id ASC");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/pricing/items")
    public ApiResponse<PageResponse<Map<String, Object>>> listPricingItems(
            @RequestParam(required = false) String market,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) Long priceBookId,
            @RequestParam(required = false) String itemType,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size
    ) {
        scopeContext.requirePermission("PRICING.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(market);
        String effectiveBranch = scopeContext.resolveBranchCode(branch);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(200, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND (pb.scope_type = 'GLOBAL_BASE' OR m.code = ?)");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND (pb.scope_type IN ('GLOBAL_BASE','MARKET','MARKET_CHANNEL','CHANNEL') OR b.code = ?)");
            params.add(effectiveBranch);
        }
        if (priceBookId != null) {
            where.append(" AND pbi.price_book_id = ?");
            params.add(priceBookId);
        }
        if (itemType != null && !itemType.isBlank() && !"ALL".equalsIgnoreCase(itemType)) {
            where.append(" AND pbi.item_type = ?");
            params.add(itemType.trim().toUpperCase());
        }
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            where.append(" AND p.category_id = ?");
            params.add(category.trim());
        }
        if (q != null && !q.isBlank()) {
            where.append(" AND (COALESCE(p.name, t.name, c.name_vi, '') ILIKE ? OR COALESCE(ps.sku_code, t.id, c.code, '') ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
        }

        String fromJoin = """
                 FROM price_book_items pbi
                 JOIN price_books pb ON pb.id = pbi.price_book_id
                 LEFT JOIN markets m ON m.id = pb.market_id
                 LEFT JOIN branches b ON b.id = pb.branch_id
                 LEFT JOIN sales_channels sc ON sc.id = pb.channel_id
                 LEFT JOIN product_skus ps ON ps.id = pbi.product_sku_id
                 LEFT JOIN products p ON p.id = ps.product_id
                 LEFT JOIN toppings t ON t.id = pbi.topping_id
                 LEFT JOIN combos c ON c.id = pbi.combo_id
                """;
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT pbi.id, pbi.id AS price_book_item_id, pbi.price_book_id, pbi.item_type,
                       pbi.product_sku_id, pbi.topping_id, pbi.combo_id, pbi.selling_price, pbi.updated_at,
                       pb.code AS price_book_code, pb.name AS price_book_name, pb.scope_type, pb.priority,
                       pb.effective_from, pb.effective_to, pb.default_tax_rate, pb.is_tax_inclusive, pb.is_active AS price_book_active,
                       m.code AS market_code, b.code AS branch_code, sc.code AS channel_code,
                       ps.sku_code, ps.display_label, ps.product_id,
                       COALESCE(p.name, t.name, c.name_vi) AS item_name,
                       p.category_id
                """ + fromJoin + where + " ORDER BY pb.priority DESC, pbi.id ASC LIMIT ? OFFSET ?",
                qParams.toArray()
        );
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @PutMapping("/pricing/adjust")
    public ApiResponse<Map<String, Object>> adjustPrice(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PRICING.EDIT");
        BigDecimal newPrice = new BigDecimal(String.valueOf(body.get("sellingPrice")));
        if (newPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("Giá bán không được âm.");
        }
        if (body.get("priceBookItemId") != null) {
            Long itemId = ((Number) body.get("priceBookItemId")).longValue();
            int updated = jdbc.update(
                    "UPDATE price_book_items SET selling_price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    newPrice, itemId
            );
            if (updated == 0) throw ApiException.notFound("Không tìm thấy dòng bảng giá #" + itemId);
            return ApiResponse.ok(Map.of("priceBookItemId", itemId, "sellingPrice", newPrice));
        }
        if (body.get("priceBookId") == null || body.get("productSkuId") == null) {
            throw ApiException.badRequest("Thiếu priceBookItemId hoặc cặp priceBookId/productSkuId.");
        }
        Long priceBookId = ((Number) body.get("priceBookId")).longValue();
        Long skuId = ((Number) body.get("productSkuId")).longValue();
        Long id = jdbc.queryForObject(
                """
                INSERT INTO price_book_items (price_book_id, item_type, product_sku_id, selling_price)
                VALUES (?, 'SKU', ?, ?)
                RETURNING id
                """,
                Long.class, priceBookId, skuId, newPrice
        );
        return ApiResponse.ok(Map.of("priceBookItemId", id, "priceBookId", priceBookId, "productSkuId", skuId, "sellingPrice", newPrice));
    }

    @GetMapping("/products/{productId}/skus")
    public ApiResponse<List<Map<String, Object>>> listProductSkus(@PathVariable Long productId) {
        scopeContext.requirePermission("CATALOG.VIEW");
        return ApiResponse.ok(jdbc.queryForList(
                "SELECT * FROM product_skus WHERE product_id = ? ORDER BY is_default DESC, id ASC",
                productId
        ));
    }

    @PostMapping("/products/{productId}/skus")
    public ApiResponse<Map<String, Object>> createProductSku(
            @PathVariable Long productId,
            @RequestBody Map<String, Object> body
    ) {
        scopeContext.requirePermission("CATALOG.EDIT");
        Integer prodExists = jdbc.queryForObject("SELECT count(*) FROM products WHERE id = ?", Integer.class, productId);
        if (prodExists == null || prodExists == 0) {
            throw ApiException.notFound("Không tìm thấy sản phẩm #" + productId);
        }
        String skuCode = body.get("skuCode") != null && !String.valueOf(body.get("skuCode")).isBlank()
                ? String.valueOf(body.get("skuCode")).trim().toUpperCase()
                : "SKU-" + productId + "-" + System.currentTimeMillis();
        String skuType = String.valueOf(body.getOrDefault("skuType", "STANDARD")).trim().toUpperCase();
        if (!java.util.Set.of("DRINK_SIZE", "PACKAGED_VARIANT", "STANDARD").contains(skuType)) {
            throw ApiException.badRequest("skuType không hợp lệ (DRINK_SIZE, PACKAGED_VARIANT, STANDARD).");
        }
        String displayLabel = body.get("displayLabel") != null && !String.valueOf(body.get("displayLabel")).isBlank()
                ? String.valueOf(body.get("displayLabel")).trim()
                : "Tiêu chuẩn";
        String sizeCode = body.get("sizeCode") == null || String.valueOf(body.get("sizeCode")).isBlank()
                ? null : String.valueOf(body.get("sizeCode")).trim();
        boolean isDefault = Boolean.TRUE.equals(body.get("isDefault"));
        Long id = jdbc.queryForObject(
                """
                INSERT INTO product_skus (product_id, sku_code, sku_type, display_label, size_code, capacity, color, is_default, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, true) RETURNING id
                """,
                Long.class, productId, skuCode, skuType, displayLabel, sizeCode, body.get("capacity"), body.get("color"), isDefault
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM product_skus WHERE id = ?", id));
    }

    @PutMapping("/skus/{skuId}")
    public ApiResponse<Map<String, Object>> updateProductSku(@PathVariable Long skuId, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        List<Map<String, Object>> existing = jdbc.queryForList("SELECT product_id FROM product_skus WHERE id = ?", skuId);
        if (existing.isEmpty()) throw ApiException.notFound("Không tìm thấy SKU #" + skuId);
        if (body.get("productId") != null) {
            Long expectedProdId = ((Number) body.get("productId")).longValue();
            Long actualProdId = ((Number) existing.get(0).get("product_id")).longValue();
            if (!expectedProdId.equals(actualProdId)) {
                throw ApiException.badRequest("SKU #" + skuId + " không thuộc sản phẩm #" + expectedProdId);
            }
        }
        String skuType = null;
        if (body.get("skuType") != null) {
            skuType = String.valueOf(body.get("skuType")).trim().toUpperCase();
            if (!java.util.Set.of("DRINK_SIZE", "PACKAGED_VARIANT", "STANDARD").contains(skuType)) {
                throw ApiException.badRequest("skuType không hợp lệ (DRINK_SIZE, PACKAGED_VARIANT, STANDARD).");
            }
        }
        jdbc.update(
                """
                UPDATE product_skus
                SET sku_type = COALESCE(?, sku_type),
                    display_label = COALESCE(?, display_label),
                    size_code = COALESCE(?, size_code),
                    capacity = COALESCE(?, capacity),
                    color = COALESCE(?, color),
                    is_default = COALESCE(?, is_default),
                    is_active = COALESCE(?, is_active),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                skuType,
                body.get("displayLabel"), body.get("sizeCode"),
                body.get("capacity"), body.get("color"),
                body.get("isDefault") instanceof Boolean d ? d : null,
                body.get("isActive") instanceof Boolean b ? b : null,
                skuId
        );
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM product_skus WHERE id = ?", skuId));
    }

    @PostMapping("/categories")
    public ApiResponse<Map<String, Object>> createCategory(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        String slug = String.valueOf(body.get("slug")).trim().toLowerCase();
        String id = body.get("id") != null && !String.valueOf(body.get("id")).isBlank()
                ? String.valueOf(body.get("id")).trim().toLowerCase()
                : slug;
        String name = String.valueOf(body.get("name")).trim();
        String defaultUnit = body.get("defaultUnit") == null ? "ly" : String.valueOf(body.get("defaultUnit"));
        int displayOrder = body.get("displayOrder") instanceof Number n ? n.intValue() : 0;
        jdbc.update(
                "INSERT INTO categories (id, slug, name, default_unit, display_order, is_active) VALUES (?, ?, ?, ?, ?, true)",
                id, slug, name, defaultUnit, displayOrder
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM categories WHERE id = ?", id));
    }

    @PutMapping("/categories/{id}")
    public ApiResponse<Map<String, Object>> updateCategory(@PathVariable String id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        int updated = jdbc.update(
                """
                UPDATE categories
                SET name = COALESCE(?, name),
                    default_unit = COALESCE(?, default_unit),
                    display_order = COALESCE(?, display_order),
                    is_active = COALESCE(?, is_active)
                WHERE id = ?
                """,
                body.get("name"), body.get("defaultUnit"),
                body.get("displayOrder") instanceof Number n ? n.intValue() : null,
                body.get("isActive") instanceof Boolean b ? b : null,
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy danh mục #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM categories WHERE id = ?", id));
    }

    @PostMapping("/combos")
    public ApiResponse<Map<String, Object>> createCombo(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String nameVi = String.valueOf(body.get("nameVi")).trim();
        BigDecimal price = new BigDecimal(String.valueOf(body.get("defaultComboPrice")));
        BigDecimal refPrice = body.get("referenceRetailPrice") != null
                ? new BigDecimal(String.valueOf(body.get("referenceRetailPrice"))) : price;
        Long id = jdbc.queryForObject(
                """
                INSERT INTO combos (code, name_vi, name_en, desc_vi, default_combo_price, reference_retail_price, is_active, is_featured)
                VALUES (?, ?, ?, ?, ?, ?, true, ?) RETURNING id
                """,
                Long.class, code, nameVi, body.get("nameEn"), body.get("descVi"), price, refPrice,
                Boolean.TRUE.equals(body.get("isFeatured"))
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM combos WHERE id = ?", id));
    }

    @PutMapping("/combos/{id}")
    public ApiResponse<Map<String, Object>> updateCombo(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        BigDecimal price = body.get("defaultComboPrice") != null ? new BigDecimal(String.valueOf(body.get("defaultComboPrice"))) : null;
        int updated = jdbc.update(
                """
                UPDATE combos
                SET name_vi = COALESCE(?, name_vi),
                    desc_vi = COALESCE(?, desc_vi),
                    default_combo_price = COALESCE(?, default_combo_price),
                    is_active = COALESCE(?, is_active)
                WHERE id = ?
                """,
                body.get("nameVi"), body.get("descVi"), price,
                body.get("isActive") instanceof Boolean b ? b : null,
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy combo #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM combos WHERE id = ?", id));
    }

    @PostMapping("/toppings")
    public ApiResponse<Map<String, Object>> createTopping(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        String id = String.valueOf(body.get("id")).trim();
        String name = String.valueOf(body.get("name")).trim();
        jdbc.update("INSERT INTO toppings (id, name, image, is_active) VALUES (?, ?, ?, true)", id, name, body.get("image"));
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM toppings WHERE id = ?", id));
    }

    @PutMapping("/toppings/{id}")
    public ApiResponse<Map<String, Object>> updateTopping(@PathVariable String id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("CATALOG.EDIT");
        int updated = jdbc.update(
                "UPDATE toppings SET name = COALESCE(?, name), image = COALESCE(?, image), is_active = COALESCE(?, is_active) WHERE id = ?",
                body.get("name"), body.get("image"),
                body.get("isActive") instanceof Boolean b ? b : null,
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy topping: " + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM toppings WHERE id = ?", id));
    }
}
