package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.FinancialMetricHelper;
import com.reve.shop.security.ScopeContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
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
            where.append(" AND o.created_at >= (?::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            params.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND o.created_at < ((?::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            params.add(to.trim());
        }

        Map<String, Object> kpi = jdbc.queryForMap(
                "SELECT "
                        + "COUNT(*) AS total_orders, "
                        + "COUNT(*) FILTER (WHERE o.order_status = 'COMPLETED') AS completed_orders, "
                        + "COUNT(*) FILTER (WHERE o.order_status = 'CANCELLED') AS cancelled_orders, "
                        + FinancialMetricHelper.GROSS_ACTIVE_REVENUE_EXPR + " AS gross_revenue, "
                        + "COALESCE(SUM(o.total_amount), 0) AS gross_order_value, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue, "
                        + FinancialMetricHelper.ADJUSTED_PRE_TAX_EXPR + " AS pre_tax_revenue, "
                        + FinancialMetricHelper.ADJUSTED_VAT_EXPR + " AS vat_amount, "
                        + FinancialMetricHelper.COMPLETED_COGS_EXPR + " AS total_cogs, "
                        + FinancialMetricHelper.CANCELLATION_WASTE_COGS_EXPR + " AS cancellation_waste_cogs, "
                        + FinancialMetricHelper.CASH_COLLECTED_EXPR + " AS cash_collected, "
                        + FinancialMetricHelper.UNPAID_COMPLETED_EXPR + " AS unpaid_completed_amount, "
                        + FinancialMetricHelper.PENDING_UNPAID_EXPR + " AS pending_unpaid_amount, "
                        + "COALESCE(SUM(o.refunded_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS total_refunded, "
                        + "COALESCE(SUM(o.returned_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS total_returned, "
                        + "COALESCE(SUM(o.refunded_amount + o.returned_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS refunds_and_returns "
                        + "FROM orders o "
                        + "JOIN branches b ON b.id = o.branch_id "
                        + "JOIN markets m ON m.id = o.market_id "
                        + where,
                params.toArray()
        );

        List<Map<String, Object>> byBranch = jdbc.queryForList(
                "SELECT b.code AS branch_code, b.name AS branch_name, m.code AS market_code, "
                        + "COUNT(*) AS order_count, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue "
                        + "FROM orders o "
                        + "JOIN branches b ON b.id = o.branch_id "
                        + "JOIN markets m ON m.id = o.market_id "
                        + where + " GROUP BY b.code, b.name, m.code ORDER BY net_revenue DESC",
                params.toArray()
        );

        List<Map<String, Object>> byChannel = jdbc.queryForList(
                "SELECT sc.code AS channel_code, sc.name AS channel_name, "
                        + "COUNT(*) AS order_count, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue "
                        + "FROM orders o "
                        + "JOIN branches b ON b.id = o.branch_id "
                        + "JOIN markets m ON m.id = o.market_id "
                        + "JOIN sales_channels sc ON sc.id = o.channel_id "
                        + where + " GROUP BY sc.code, sc.name ORDER BY net_revenue DESC",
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
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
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
        if (from != null && !from.isBlank()) {
            where.append(" AND o.created_at >= (?::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            params.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            where.append(" AND o.created_at < ((?::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            params.add(to.trim());
        }
        List<Map<String, Object>> branchRows = jdbc.queryForList(
                "SELECT m.code AS market_code, b.code AS branch_code, b.name AS branch_name, "
                        + "COUNT(*) FILTER (WHERE o.order_status = 'COMPLETED') AS active_orders, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue, "
                        + FinancialMetricHelper.COMPLETED_COGS_EXPR + " AS cogs "
                        + "FROM orders o "
                        + "JOIN branches b ON b.id = o.branch_id "
                        + "JOIN markets m ON m.id = o.market_id "
                        + where + " GROUP BY m.code, b.code, b.name ORDER BY net_revenue DESC",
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
    public ApiResponse<Map<String, Object>> simulate(@RequestBody(required = false) Map<String, Object> body) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        Map<String, Object> req = body == null ? Map.of() : body;
        BigDecimal fixedCost = parseDecimal(req.containsKey("fixedCost") ? req.get("fixedCost") : "50000000", "fixedCost");
        BigDecimal avgPrice = parseDecimal(req.containsKey("avgPrice") ? req.get("avgPrice") : "55000", "avgPrice");
        BigDecimal avgVarCost = parseDecimal(req.containsKey("avgVarCost") ? req.get("avgVarCost") : "22000", "avgVarCost");

        if (fixedCost.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("fixedCost phải >= 0.");
        }
        if (avgPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("avgPrice phải > 0.");
        }
        if (avgVarCost.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("avgVarCost phải >= 0.");
        }

        BigDecimal margin = avgPrice.subtract(avgVarCost);
        boolean feasible;
        String reason;
        Long breakEvenUnits = null;
        BigDecimal breakEvenRevenue = null;

        if (margin.compareTo(BigDecimal.ZERO) <= 0) {
            feasible = false;
            reason = "NO_BREAK_EVEN_NON_POSITIVE_MARGIN";
        } else if (fixedCost.compareTo(BigDecimal.ZERO) == 0) {
            feasible = true;
            reason = "ZERO_FIXED_COST_POSITIVE_MARGIN";
            breakEvenUnits = 0L;
            breakEvenRevenue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        } else {
            BigDecimal unitsBd = fixedCost.divide(margin, 0, RoundingMode.CEILING);
            if (unitsBd.compareTo(BigDecimal.valueOf(1_000_000_000_000L)) > 0) {
                throw ApiException.badRequest("Số lượng hòa vốn vượt quá giới hạn tính toán hợp lệ.");
            }
            feasible = true;
            reason = "OK";
            breakEvenUnits = unitsBd.longValueExact();
            breakEvenRevenue = BigDecimal.valueOf(breakEvenUnits).multiply(avgPrice).setScale(2, RoundingMode.HALF_UP);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("feasible", feasible);
        out.put("reason", reason);
        out.put("breakEvenUnits", breakEvenUnits);
        out.put("breakEvenRevenue", breakEvenRevenue);
        out.put("unitContributionMargin", margin);
        out.put("fixedCost", fixedCost);
        out.put("avgPrice", avgPrice);
        out.put("avgVarCost", avgVarCost);
        return ApiResponse.ok(out);
    }

    private BigDecimal parseDecimal(Object v, String field) {
        if (v == null) {
            throw ApiException.badRequest(field + " không được để trống.");
        }
        String raw = String.valueOf(v).trim();
        if (raw.isEmpty() || "NaN".equalsIgnoreCase(raw) || "Infinity".equalsIgnoreCase(raw) || "-Infinity".equalsIgnoreCase(raw)) {
            throw ApiException.badRequest(field + " không hợp lệ.");
        }
        try {
            return new BigDecimal(raw);
        } catch (NumberFormatException e) {
            throw ApiException.badRequest(field + " phải là số hợp lệ.");
        }
    }
}
