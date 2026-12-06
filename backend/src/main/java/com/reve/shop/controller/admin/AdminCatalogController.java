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
        String code = String.valueOf(body.getOrDefault("productCode", "PRD-" + System.currentTimeMillis()));
        String name = String.valueOf(body.get("name"));
        String slug = String.valueOf(body.getOrDefault("slug", code.toLowerCase()));
        String categoryId = String.valueOf(body.get("categoryId"));
        String image = body.get("image") == null ? null : String.valueOf(body.get("image"));
        String desc = body.get("description") == null ? null : String.valueOf(body.get("description"));
        Long id = jdbc.queryForObject(
                """
                INSERT INTO products (product_code, name, slug, category_id, image, description, status)
                VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE') RETURNING id
                """,
                Long.class, code, name, slug, categoryId, image, desc
        );
        return ApiResponse.created(Map.of("id", id, "productCode", code, "name", name));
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

    @PutMapping("/pricing/adjust")
    public ApiResponse<Map<String, Object>> adjustPrice(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("PRICING.EDIT");
        Long itemId = ((Number) body.get("priceBookItemId")).longValue();
        BigDecimal newPrice = new BigDecimal(String.valueOf(body.get("sellingPrice")));
        int updated = jdbc.update("UPDATE price_book_items SET selling_price = ? WHERE id = ?", newPrice, itemId);
        if (updated == 0) throw ApiException.notFound("Không tìm thấy dòng bảng giá #" + itemId);
        return ApiResponse.ok(Map.of("priceBookItemId", itemId, "sellingPrice", newPrice));
    }
}
