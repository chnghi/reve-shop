package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.FinancialMetricHelper;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/admin/finance")
public class AdminFinanceController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;

    public AdminFinanceController(JdbcTemplate jdbc, ScopeContext scopeContext) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
    }

    @GetMapping("/pnl")
    public ApiResponse<Map<String, Object>> pnl(
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        String effectiveMarket = scopeContext.resolveMarketCode(null);

        StringBuilder orderWhere = new StringBuilder(" WHERE 1=1");
        StringBuilder expWhere = new StringBuilder(" WHERE oe.approval_status = 'APPROVED'");
        List<Object> oParams = new ArrayList<>();
        List<Object> eParams = new ArrayList<>();

        if (effectiveMarket != null) {
            orderWhere.append(" AND m.code = ?");
            oParams.add(effectiveMarket);
            expWhere.append(" AND m.code = ?");
            eParams.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            orderWhere.append(" AND b.code = ?");
            oParams.add(effectiveBranch);
            expWhere.append(" AND b.code = ?");
            eParams.add(effectiveBranch);
        }
        if (from != null && !from.isBlank()) {
            orderWhere.append(" AND o.created_at >= (?::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            oParams.add(from.trim());
            expWhere.append(" AND oe.incurred_date >= ?::date");
            eParams.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            orderWhere.append(" AND o.created_at < ((?::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')");
            oParams.add(to.trim());
            expWhere.append(" AND oe.incurred_date <= ?::date");
            eParams.add(to.trim());
        }

        Map<String, Object> rev = jdbc.queryForMap(
                "SELECT "
                        + "COUNT(*) FILTER (WHERE o.order_status = 'COMPLETED') AS completed_orders, "
                        + FinancialMetricHelper.GROSS_ACTIVE_REVENUE_EXPR + " AS gross_revenue, "
                        + "COALESCE(SUM(o.total_amount), 0) AS gross_order_value, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue, "
                        + FinancialMetricHelper.ADJUSTED_PRE_TAX_EXPR + " AS pre_tax_revenue, "
                        + FinancialMetricHelper.ADJUSTED_VAT_EXPR + " AS vat_collected, "
                        + "COALESCE(SUM(o.refunded_amount + o.returned_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0) AS refunds_and_returns, "
                        + FinancialMetricHelper.COMPLETED_COGS_EXPR + " AS cogs, "
                        + FinancialMetricHelper.CANCELLATION_WASTE_COGS_EXPR + " AS cancellation_waste_cogs, "
                        + FinancialMetricHelper.CASH_COLLECTED_EXPR + " AS cash_collected, "
                        + FinancialMetricHelper.UNPAID_COMPLETED_EXPR + " AS unpaid_completed_amount, "
                        + FinancialMetricHelper.PENDING_UNPAID_EXPR + " AS pending_unpaid_amount "
                        + "FROM orders o "
                        + "JOIN branches b ON b.id = o.branch_id "
                        + "JOIN markets m ON m.id = o.market_id "
                        + orderWhere,
                oParams.toArray()
        );

        BigDecimal opex = jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(oe.amount), 0)
                FROM operating_expenses oe
                LEFT JOIN branches b ON b.id = oe.branch_id
                LEFT JOIN markets m ON m.id = oe.market_id
                """ + expWhere,
                BigDecimal.class,
                eParams.toArray()
        );

        BigDecimal preTaxRev = (BigDecimal) rev.get("pre_tax_revenue");
        BigDecimal cogs = (BigDecimal) rev.get("cogs");
        BigDecimal safeOpex = opex == null ? BigDecimal.ZERO : opex;
        BigDecimal grossProfit = preTaxRev.subtract(cogs);
        BigDecimal netProfit = grossProfit.subtract(safeOpex);

        Map<String, Object> result = new LinkedHashMap<>(rev);
        result.put("opex", safeOpex);
        result.put("grossProfit", grossProfit);
        result.put("operatingProfit", netProfit);
        result.put("netProfit", netProfit);
        return ApiResponse.ok(result);
    }

    @GetMapping("/expenses")
    public ApiResponse<PageResponse<Map<String, Object>>> listExpenses(
            @RequestParam(required = false) String branchCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        UserPrincipal actor = scopeContext.currentUser();
        if (!actor.hasPermission("FINANCE_BI.VIEW") && !actor.hasPermission("COSTS.CREATE")) {
            throw ApiException.forbidden("Thiếu quyền xem chi phí.");
        }
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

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

        String fromJoin = " FROM operating_expenses oe LEFT JOIN branches b ON b.id = oe.branch_id LEFT JOIN markets m ON m.id = COALESCE(oe.market_id, b.market_id) LEFT JOIN expense_categories ec ON ec.id = oe.category_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = "SELECT oe.*, b.code AS branch_code, ec.name AS category_name" +
                fromJoin + where + " ORDER BY oe.incurred_date DESC, oe.id DESC LIMIT ? OFFSET ?";
        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    public record CreateExpenseRequest(
            @NotNull Long categoryId,
            @NotBlank String costNature,
            Long branchId,
            @NotBlank String incurredDate,
            @NotNull BigDecimal amount,
            String description
    ) {}

    @PostMapping("/expenses")
    public ApiResponse<Map<String, Object>> createExpense(@Valid @RequestBody CreateExpenseRequest req) {
        scopeContext.requirePermission("COSTS.CREATE");
        UserPrincipal actor = scopeContext.currentUser();
        Long branchId = scopeContext.resolveBranchId(req.branchId());
        Long marketId = null;
        if (branchId != null) {
            marketId = jdbc.queryForObject("SELECT market_id FROM branches WHERE id = ?", Long.class, branchId);
        } else {
            marketId = scopeContext.resolveMarketId(null);
        }

        String code = "EXP-" + System.currentTimeMillis();
        Long id = jdbc.queryForObject(
                """
                INSERT INTO operating_expenses (
                    expense_code, category_id, cost_nature, market_id, branch_id,
                    expense_month, incurred_date, amount, description,
                    approval_status, created_by, is_simulated
                ) VALUES (
                    ?, ?, ?, ?, ?,
                    date_trunc('month', ?::date)::date, ?::date, ?, ?,
                    'DRAFT', ?, false
                ) RETURNING id
                """,
                Long.class,
                code, req.categoryId(), req.costNature().trim().toUpperCase(), marketId, branchId,
                req.incurredDate(), req.incurredDate(), req.amount(), req.description(),
                actor.getAccountId()
        );
        return ApiResponse.created(Map.of("id", id, "expenseCode", code, "approvalStatus", "DRAFT"));
    }

    @RequestMapping(value = "/expenses/{id}", method = {RequestMethod.PUT, RequestMethod.PATCH})
    public ApiResponse<Map<String, Object>> updateExpense(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        scopeContext.requirePermission("COSTS.EDIT");
        UserPrincipal actor = scopeContext.currentUser();

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT oe.id, oe.market_id, m.code AS market_code, b.code AS branch_code FROM operating_expenses oe LEFT JOIN branches b ON b.id = oe.branch_id LEFT JOIN markets m ON m.id = COALESCE(oe.market_id, b.market_id) WHERE oe.id = ?",
                id
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy khoản chi #" + id);
        String bCode = (String) rows.get(0).get("branch_code");
        String mCode = (String) rows.get(0).get("market_code");
        if (bCode != null) {
            scopeContext.resolveBranchCode(bCode);
        } else if (mCode != null) {
            scopeContext.resolveMarketCode(mCode);
        }

        String status = body.get("approvalStatus") == null ? null : String.valueOf(body.get("approvalStatus")).toUpperCase();
        String desc = body.get("description") == null ? null : String.valueOf(body.get("description"));
        jdbc.update(
                """
                UPDATE operating_expenses
                SET approval_status = COALESCE(?, approval_status),
                    description = COALESCE(?, description),
                    approved_by = CASE WHEN ? = 'APPROVED' THEN ? ELSE approved_by END
                WHERE id = ?
                """,
                status, desc, status, actor.getAccountId(), id
        );
        return ApiResponse.ok(Map.of("id", id, "updated", true));
    }

    @GetMapping("/expense-categories")
    public ApiResponse<List<Map<String, Object>>> expenseCategories() {
        UserPrincipal actor = scopeContext.currentUser();
        if (!actor.hasPermission("FINANCE_BI.VIEW") && !actor.hasPermission("COSTS.CREATE")) {
            throw ApiException.forbidden("Thiếu quyền xem danh mục chi phí.");
        }
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM expense_categories ORDER BY id"));
    }

    @GetMapping("/benchmark")
    public ApiResponse<Map<String, Object>> benchmark(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        String effectiveBranch = scopeContext.resolveBranchCode(null);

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

        String dateFilter = "";
        List<Object> dateParams = new ArrayList<>();
        String expDateFilter = "";
        List<Object> expDateParams = new ArrayList<>();
        if (from != null && !from.isBlank()) {
            dateFilter += " AND o.created_at >= (?::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')";
            dateParams.add(from.trim());
            expDateFilter += " AND oe.incurred_date >= ?::date";
            expDateParams.add(from.trim());
        }
        if (to != null && !to.isBlank()) {
            dateFilter += " AND o.created_at < ((?::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')";
            dateParams.add(to.trim());
            expDateFilter += " AND oe.incurred_date <= ?::date";
            expDateParams.add(to.trim());
        }

        List<Object> allParams = new ArrayList<>();
        allParams.addAll(dateParams);
        allParams.addAll(expDateParams);
        allParams.addAll(params);

        List<Map<String, Object>> branches = jdbc.queryForList(
                "SELECT b.id AS branch_id, b.code AS branch_code, b.name AS branch_name, m.code AS market_code, "
                        + "COUNT(o.id) FILTER (WHERE o.order_status = 'COMPLETED') AS completed_orders, "
                        + FinancialMetricHelper.NET_REVENUE_EXPR + " AS net_revenue, "
                        + FinancialMetricHelper.ADJUSTED_PRE_TAX_EXPR + " AS pre_tax_revenue, "
                        + FinancialMetricHelper.COMPLETED_COGS_EXPR + " AS cogs, "
                        + "COALESCE(MAX(exp.total_opex), 0) AS total_opex "
                        + "FROM branches b "
                        + "JOIN markets m ON m.id = b.market_id "
                        + "LEFT JOIN orders o ON o.branch_id = b.id " + dateFilter + " "
                        + "LEFT JOIN ("
                        + "SELECT oe.branch_id, SUM(oe.amount) AS total_opex "
                        + "FROM operating_expenses oe "
                        + "WHERE oe.approval_status = 'APPROVED' " + expDateFilter + " "
                        + "GROUP BY oe.branch_id"
                        + ") exp ON exp.branch_id = b.id "
                        + where + " GROUP BY b.id, b.code, b.name, m.code ORDER BY net_revenue DESC",
                allParams.toArray()
        );
        return ApiResponse.ok(Map.of("branches", branches));
    }

    @GetMapping("/product-margins")
    public ApiResponse<List<Map<String, Object>>> productMargins() {
        scopeContext.requirePermission("FINANCE_BI.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM v_product_unit_economics ORDER BY gross_margin_pct DESC"));
    }

    @GetMapping("/export")
    public org.springframework.http.ResponseEntity<byte[]> exportFinance(
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        scopeContext.requirePermission("FINANCE_BI.EXPORT");
        Map<String, Object> pnlData = pnl(branchCode, from, to).data();
        StringBuilder csv = new StringBuilder("metric,value\n");
        for (Map.Entry<String, Object> e : pnlData.entrySet()) {
            csv.append(e.getKey()).append(',').append(e.getValue()).append('\n');
        }
        byte[] bytes = csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"finance-pnl.csv\"")
                .contentType(new org.springframework.http.MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(bytes);
    }

    @DeleteMapping("/expenses/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng dữ liệu tài chính (FINANCE_BI).");
    }
}
