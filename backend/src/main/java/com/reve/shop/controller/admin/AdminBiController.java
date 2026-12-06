package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiResponse;
import com.reve.shop.security.ScopeContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminBiController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;

    public AdminBiController(JdbcTemplate jdbc, ScopeContext scopeContext) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
    }

    @GetMapping("/bi/dashboard")
    public ApiResponse<Map<String, Object>> dashboard(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String market,
            @RequestParam(required = false) String branch
    ) {
        scopeContext.requirePermission("DASHBOARD.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(market);
        String effectiveBranch = scopeContext.resolveBranchCode(branch);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        if (from != null && !from.isBlank()) {
            where.append(" AND o.created_at >= ?::date");
            params.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND o.created_at < (?::date + INTERVAL '1 day')");
            params.add(to.trim());
        }

        Map<String, Object> kpi = jdbc.queryForMap(
                """
                SELECT
                    COUNT(*) AS total_orders,
                    COUNT(*) FILTER (WHERE o.order_status = 'COMPLETED') AS completed_orders,
                    COUNT(*) FILTER (WHERE o.order_status = 'CANCELLED') AS cancelled_orders,
                    COALESCE(SUM(o.total_amount), 0) AS gross_revenue,
                    COALESCE(SUM(o.total_amount - o.refunded_amount - o.returned_amount)
                        FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS net_revenue,
                    COALESCE(SUM(o.tax_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS vat_amount,
                    COALESCE(SUM(o.total_cogs_amount) FILTER (WHERE o.order_status = 'COMPLETED'), 0) AS total_cogs,
                    COALESCE(SUM(o.refunded_amount), 0) AS total_refunded
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                """ + where,
                params.toArray()
        );

        List<Map<String, Object>> byBranch = jdbc.queryForList(
                """
                SELECT b.code AS branch_code, b.name AS branch_name, m.code AS market_code,
                       COUNT(*) AS order_count,
                       COALESCE(SUM(o.total_amount - o.refunded_amount - o.returned_amount)
                           FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS net_revenue
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                """ + where + " GROUP BY b.code, b.name, m.code ORDER BY net_revenue DESC",
                params.toArray()
        );

        List<Map<String, Object>> byChannel = jdbc.queryForList(
                """
                SELECT sc.code AS channel_code, sc.name AS channel_name,
                       COUNT(*) AS order_count,
                       COALESCE(SUM(o.total_amount - o.refunded_amount - o.returned_amount)
                           FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS net_revenue
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                JOIN sales_channels sc ON sc.id = o.channel_id
                """ + where + " GROUP BY sc.code, sc.name ORDER BY net_revenue DESC",
                params.toArray()
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("kpi", kpi);
        result.put("byBranch", byBranch);
        result.put("byChannel", byChannel);
        result.put("scope", Map.of(
                "market", effectiveMarket == null ? "ALL" : effectiveMarket,
                "branch", effectiveBranch == null ? "ALL" : effectiveBranch
        ));
        return ApiResponse.ok(result);
    }

    @GetMapping("/bi/reports/{tab}")
    public ApiResponse<Map<String, Object>> reportTab(
            @PathVariable String tab,
            @RequestParam(required = false) String market,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(market);
        String effectiveBranch = scopeContext.resolveBranchCode(branch);

        List<Map<String, Object>> unitEconomics;
        Long total = jdbc.queryForObject("SELECT count(*) FROM v_product_unit_economics", Long.class);
        if (page != null && size != null) {
            int safePage = Math.max(0, page);
            int safeSize = Math.min(500, Math.max(1, size));
            unitEconomics = jdbc.queryForList(
                    "SELECT * FROM v_product_unit_economics ORDER BY product_id, sku_id LIMIT ? OFFSET ?",
                    safeSize, safePage * safeSize
            );
        } else {
            unitEconomics = jdbc.queryForList("SELECT * FROM v_product_unit_economics ORDER BY product_id, sku_id");
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("tab", tab);
        payload.put("market", effectiveMarket == null ? "ALL" : effectiveMarket);
        payload.put("branch", effectiveBranch == null ? "ALL" : effectiveBranch);
        payload.put("total", total == null ? 0 : total);
        payload.put("rows", unitEconomics);
        return ApiResponse.ok(payload);
    }

    @GetMapping("/bi/reports/export")
    public org.springframework.http.ResponseEntity<byte[]> exportReport(
            @RequestParam(required = false) String market,
            @RequestParam(required = false) String branch
    ) {
        scopeContext.requirePermission("FINANCE_BI.EXPORT");
        String effectiveMarket = scopeContext.resolveMarketCode(market);
        String effectiveBranch = scopeContext.resolveBranchCode(branch);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        List<Map<String, Object>> branchRows = jdbc.queryForList(
                """
                SELECT m.code AS market_code, b.code AS branch_code, b.name AS branch_name,
                       COUNT(*) FILTER (WHERE o.order_status <> 'CANCELLED') AS active_orders,
                       COALESCE(SUM(o.total_amount - o.refunded_amount - o.returned_amount)
                           FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS net_revenue,
                       COALESCE(SUM(o.total_cogs_amount) FILTER (WHERE o.order_status = 'COMPLETED' AND o.payment_status <> 'REFUNDED'), 0) AS cogs
                FROM orders o
                JOIN branches b ON b.id = o.branch_id
                JOIN markets m ON m.id = o.market_id
                """ + where + " GROUP BY m.code, b.code, b.name ORDER BY net_revenue DESC",
                params.toArray()
        );

        StringBuilder csv = new StringBuilder("market_code,branch_code,branch_name,active_orders,net_revenue,cogs\n");
        for (Map<String, Object> r : branchRows) {
            csv.append(r.get("market_code")).append(',')
               .append(r.get("branch_code")).append(',')
               .append("\"").append(String.valueOf(r.get("branch_name")).replace("\"", "\"\"")).append("\",")
               .append(r.get("active_orders")).append(',')
               .append(r.get("net_revenue")).append(',')
               .append(r.get("cogs")).append('\n');
        }
        byte[] bytes = csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bi-report.csv\"")
                .contentType(new org.springframework.http.MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(bytes);
    }

    @GetMapping("/dss/findings")
    public ApiResponse<List<Map<String, Object>>> dssFindings(
            @RequestParam(required = false) String branch
    ) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        String effectiveBranch = scopeContext.resolveBranchCode(branch);

        StringBuilder sql = new StringBuilder(
                """
                SELECT b.code AS branch_code, ii.item_code, ii.name AS item_name,
                       COUNT(*) AS expired_batches,
                       COALESCE(SUM(ib.remaining_qty * ib.import_unit_cost), 0) AS expired_value
                FROM inventory_batches ib
                JOIN branches b ON b.id = ib.branch_id
                JOIN markets m ON m.id = b.market_id
                JOIN inventory_items ii ON ii.id = ib.inventory_item_id
                WHERE ib.expired_at < CURRENT_DATE AND ib.remaining_qty > 0
                """
        );
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            sql.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            sql.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        sql.append(" GROUP BY b.code, ii.item_code, ii.name ORDER BY expired_value DESC LIMIT 20");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/dss/actions")
    public ApiResponse<Map<String, Object>> dssActions(@RequestParam(required = false) String branch) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branch);
        String effectiveMarket = scopeContext.resolveMarketCode(null);

        StringBuilder where = new StringBuilder(" WHERE bi.available_qty <= bi.min_stock_threshold");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        List<Map<String, Object>> lowStock = jdbc.queryForList(
                """
                SELECT b.code AS branch_code, ii.item_code, ii.name AS item_name,
                       bi.on_hand_qty, bi.reserved_qty, bi.available_qty, bi.min_stock_threshold
                FROM branch_inventory bi
                JOIN branches b ON b.id = bi.branch_id
                JOIN markets m ON m.id = b.market_id
                JOIN inventory_items ii ON ii.id = bi.inventory_item_id
                """ + where + " ORDER BY (bi.min_stock_threshold - bi.available_qty) DESC LIMIT 20",
                params.toArray()
        );
        return ApiResponse.ok(Map.of("lowStockAlerts", lowStock, "expiredAlerts", dssFindings(branch).data()));
    }

    @PostMapping("/dss/simulate")
    public ApiResponse<Map<String, Object>> simulate(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        double fixedCost = toDouble(body.getOrDefault("fixedCost", 50000000));
        double avgPrice = toDouble(body.getOrDefault("avgPrice", 55000));
        double avgVarCost = toDouble(body.getOrDefault("avgVarCost", 22000));
        double margin = Math.max(1, avgPrice - avgVarCost);
        long breakEvenUnits = (long) Math.ceil(fixedCost / margin);
        double breakEvenRevenue = breakEvenUnits * avgPrice;
        return ApiResponse.ok(Map.of(
                "breakEvenUnits", breakEvenUnits,
                "breakEvenRevenue", breakEvenRevenue,
                "unitContributionMargin", margin
        ));
    }

    private double toDouble(Object v) {
        if (v instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(String.valueOf(v)); } catch (Exception e) { return 0; }
    }
}
