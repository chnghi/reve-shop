package com.reve.shop.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class PricingService {

    private final JdbcTemplate jdbc;

    public PricingService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record SkuPriceResult(
            Long priceBookId,
            BigDecimal catalogPrice,
            BigDecimal effectivePrice,
            Long flashSaleItemId,
            Integer flashSaleMaxQty,
            Integer flashSaleRemainingQuota
    ) {}

    public SkuPriceResult resolveSkuPrice(Long skuId, Long marketId, Long branchId, Long channelId, boolean forUpdate) {
        List<Map<String, Object>> priceRows = jdbc.queryForList(
                """
                SELECT pbi.price_book_id, pbi.selling_price
                FROM price_book_items pbi
                JOIN price_books pb ON pb.id = pbi.price_book_id
                WHERE pbi.product_sku_id = ? AND pb.is_active = true
                  AND (pb.effective_from IS NULL OR pb.effective_from <= CURRENT_TIMESTAMP)
                  AND (pb.effective_to IS NULL OR pb.effective_to >= CURRENT_TIMESTAMP)
                  AND (?::bigint IS NULL OR pb.market_id IS NULL OR pb.market_id = ?)
                  AND (?::bigint IS NULL OR pb.channel_id IS NULL OR pb.channel_id = ?)
                ORDER BY pb.priority DESC, pbi.id ASC
                LIMIT 1
                """,
                skuId, marketId, marketId, channelId, channelId
        );
        Long priceBookId = priceRows.isEmpty() ? null : ((Number) priceRows.get(0).get("price_book_id")).longValue();
        BigDecimal catalogPrice = priceRows.isEmpty() ? BigDecimal.ZERO : new BigDecimal(String.valueOf(priceRows.get(0).get("selling_price")));
        BigDecimal effectivePrice = catalogPrice;
        Long flashSaleItemId = null;
        Integer maxPerOrder = null;
        Integer remainingQuota = null;

        String lockClause = forUpdate ? " FOR UPDATE OF fsi" : "";
        List<Map<String, Object>> fsRows = jdbc.queryForList(
                """
                SELECT fsi.id, fsi.sale_price, fsi.stock_quota, fsi.used_quota, fsi.max_qty_per_order
                FROM flash_sale_items fsi
                JOIN flash_sales fs ON fs.id = fsi.flash_sale_id
                WHERE fsi.product_sku_id = ? AND fs.is_active = true
                  AND CURRENT_TIMESTAMP BETWEEN fs.start_time AND fs.end_time
                  AND (?::bigint IS NULL OR fs.market_id IS NULL OR fs.market_id = ?)
                  AND (?::bigint IS NULL OR fs.branch_id IS NULL OR fs.branch_id = ?)
                  AND (?::bigint IS NULL OR fs.channel_id IS NULL OR fs.channel_id = ?)
                ORDER BY fsi.sale_price ASC
                LIMIT 1
                """ + lockClause,
                skuId, marketId, marketId, branchId, branchId, channelId, channelId
        );
        if (!fsRows.isEmpty()) {
            Map<String, Object> fs = fsRows.get(0);
            flashSaleItemId = ((Number) fs.get("id")).longValue();
            effectivePrice = new BigDecimal(String.valueOf(fs.get("sale_price")));
            maxPerOrder = fs.get("max_qty_per_order") == null ? null : ((Number) fs.get("max_qty_per_order")).intValue();
            if (fs.get("stock_quota") != null) {
                int quota = ((Number) fs.get("stock_quota")).intValue();
                int used = ((Number) fs.get("used_quota")).intValue();
                remainingQuota = Math.max(0, quota - used);
            }
        }
        return new SkuPriceResult(priceBookId, catalogPrice, effectivePrice, flashSaleItemId, maxPerOrder, remainingQuota);
    }

    public Map<String, Object> resolveToppingPrice(String toppingId, Long marketId, Long channelId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT pbi.price_book_id, pbi.selling_price
                FROM price_book_items pbi
                JOIN price_books pb ON pb.id = pbi.price_book_id
                WHERE pbi.topping_id = ? AND pb.is_active = true
                  AND (pb.effective_from IS NULL OR pb.effective_from <= CURRENT_TIMESTAMP)
                  AND (pb.effective_to IS NULL OR pb.effective_to >= CURRENT_TIMESTAMP)
                  AND (?::bigint IS NULL OR pb.market_id IS NULL OR pb.market_id = ?)
                  AND (?::bigint IS NULL OR pb.channel_id IS NULL OR pb.channel_id = ?)
                ORDER BY pb.priority DESC, pbi.id ASC
                LIMIT 1
                """,
                toppingId, marketId, marketId, channelId, channelId
        );
        if (rows.isEmpty()) {
            return Map.of("selling_price", BigDecimal.ZERO);
        }
        return rows.get(0);
    }
}
