package com.reve.shop.controller.storefront;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class StorefrontCatalogController {

    private final JdbcTemplate jdbc;

    public StorefrontCatalogController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/categories")
    @Cacheable("storefrontCategories")
    public ApiResponse<List<Map<String, Object>>> categories() {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, slug, name, default_unit, icon, display_order, is_active FROM categories WHERE is_active = true ORDER BY display_order, id"
        );
        return ApiResponse.ok(rows);
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<Map<String, Object>>> products(
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE p.status = 'ACTIVE'");
        List<Object> params = new ArrayList<>();
        if (categoryId != null && !categoryId.isBlank() && !"all".equalsIgnoreCase(categoryId)) {
            where.append(" AND (p.category_id::text = ? OR c.slug = ?)");
            params.add(categoryId.trim());
            params.add(categoryId.trim());
        }
        if (search != null && !search.isBlank()) {
            where.append(" AND (LOWER(p.name) LIKE LOWER(?) OR LOWER(p.product_code) LIKE LOWER(?))");
            String kw = "%" + search.trim() + "%";
            params.add(kw);
            params.add(kw);
        }

        Long total = jdbc.queryForObject(
                "SELECT count(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id" + where,
                Long.class, params.toArray()
        );

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(safeSize);
        queryParams.add(safePage * safeSize);

        String sql = """
                SELECT p.id, p.product_code, p.name, p.slug, p.category_id, c.name AS category_name,
                       p.image, p.image_hot, p.image_ice, p.description, p.has_topping, p.specification, p.status,
                       (SELECT MIN(pbi.selling_price)
                        FROM product_skus ps
                        JOIN price_book_items pbi ON pbi.product_sku_id = ps.id
                        WHERE ps.product_id = p.id AND ps.is_active = true) AS base_price
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                """ + where + " ORDER BY p.id ASC LIMIT ? OFFSET ?";

        List<Map<String, Object>> items = jdbc.queryForList(sql, queryParams.toArray());
        return ApiResponse.ok(PageResponse.of(items, safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/products/{id}")
    public ApiResponse<Map<String, Object>> productDetail(@PathVariable Long id) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT p.*, c.name AS category_name, c.slug AS category_slug
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                WHERE p.id = ?
                """,
                id
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy sản phẩm #" + id);
        }
        Map<String, Object> product = new LinkedHashMap<>(rows.get(0));

        List<Map<String, Object>> skus = jdbc.queryForList(
                """
                SELECT ps.id, ps.sku_code, ps.sku_type, ps.display_label, ps.size_code, ps.capacity, ps.color,
                       ps.is_default, ps.is_active,
                       COALESCE((SELECT pbi.selling_price FROM price_book_items pbi
                                 WHERE pbi.product_sku_id = ps.id ORDER BY pbi.id ASC LIMIT 1), 0) AS price
                FROM product_skus ps
                WHERE ps.product_id = ? AND ps.is_active = true
                ORDER BY ps.is_default DESC, ps.id ASC
                """,
                id
        );
        List<Map<String, Object>> allowedToppings = jdbc.queryForList(
                """
                SELECT t.id, t.name, t.image,
                       COALESCE((SELECT pbi.selling_price FROM price_book_items pbi
                                 WHERE pbi.topping_id = t.id ORDER BY pbi.id ASC LIMIT 1), 0) AS price
                FROM product_allowed_toppings pat
                JOIN toppings t ON t.id = pat.topping_id
                WHERE pat.product_id = ? AND t.is_active = true
                ORDER BY t.name
                """,
                id
        );
        product.put("skus", skus);
        product.put("allowedToppings", allowedToppings);
        return ApiResponse.ok(product);
    }

    @GetMapping("/toppings")
    @Cacheable("storefrontToppings")
    public ApiResponse<List<Map<String, Object>>> toppings() {
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT t.id, t.name, t.image, t.is_active,
                       COALESCE((SELECT pbi.selling_price FROM price_book_items pbi
                                 WHERE pbi.topping_id = t.id ORDER BY pbi.id ASC LIMIT 1), 0) AS price
                FROM toppings t
                WHERE t.is_active = true
                ORDER BY t.name
                """
        );
        return ApiResponse.ok(rows);
    }

    @GetMapping("/combos")
    public ApiResponse<List<Map<String, Object>>> combos(
            @RequestParam(required = false) String group,
            @RequestParam(required = false) Boolean featured
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT c.id, c.code, c.name_vi, c.name_en, c.desc_vi, c.desc_en,
                       c.default_combo_price, c.reference_retail_price, c.image_url, c.sub_image_url,
                       c.display_order, c.is_active, c.is_featured
                FROM combos c
                WHERE c.is_active = true
                """);
        List<Object> params = new ArrayList<>();
        if (featured != null) {
            sql.append(" AND c.is_featured = ?");
            params.add(featured);
        }
        if (group != null && !group.isBlank()) {
            sql.append("""
                     AND EXISTS (
                         SELECT 1 FROM combo_group_mapping cgm
                         JOIN combo_groups cg ON cg.id = cgm.group_id
                         WHERE cgm.combo_id = c.id AND (cg.code = ? OR cg.id::text = ?)
                     )
                    """);
            params.add(group.trim());
            params.add(group.trim());
        }
        sql.append(" ORDER BY c.display_order, c.id");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/combos/groups")
    public ApiResponse<List<Map<String, Object>>> comboGroups() {
        return ApiResponse.ok(jdbc.queryForList(
                "SELECT id, code, name_vi, name_en, display_order FROM combo_groups ORDER BY display_order, id"
        ));
    }

    @GetMapping("/combos/{idOrCode}")
    public ApiResponse<Map<String, Object>> comboDetail(@PathVariable String idOrCode) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT * FROM combos WHERE id::text = ? OR code = ?",
                idOrCode, idOrCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy combo: " + idOrCode);
        }
        Map<String, Object> combo = new LinkedHashMap<>(rows.get(0));
        Long comboId = ((Number) combo.get("id")).longValue();
        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT ci.id, ci.quantity, ps.id AS product_sku_id, ps.sku_code, ps.display_label,
                       p.id AS product_id, p.name AS product_name, p.image
                FROM combo_items ci
                JOIN product_skus ps ON ps.id = ci.product_sku_id
                JOIN products p ON p.id = ps.product_id
                WHERE ci.combo_id = ?
                """,
                comboId
        );
        combo.put("items", items);
        return ApiResponse.ok(combo);
    }

    @GetMapping("/branches")
    @Cacheable("storefrontBranches")
    public ApiResponse<List<Map<String, Object>>> branches() {
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT b.id, b.code, b.name, b.street_address, b.ward_name_snapshot, b.province_name_snapshot,
                       b.phone, b.open_time, b.close_time, m.code AS market_code, m.name AS market_name
                FROM branches b
                JOIN markets m ON m.id = b.market_id
                WHERE b.status = 'ACTIVE'
                ORDER BY b.id
                """
        ));
    }
}
