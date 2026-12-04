package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.service.FastQueryService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/inventory")
public class AdminInventoryController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;
    private final FastQueryService fastQueryService;

    public AdminInventoryController(JdbcTemplate jdbc, ScopeContext scopeContext, FastQueryService fastQueryService) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
        this.fastQueryService = fastQueryService;
    }

    @GetMapping("/stock")
    public ApiResponse<PageResponse<Map<String, Object>>> stock(
            @RequestParam(required = false) String branchCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("INVENTORY.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        String effectiveMarket = scopeContext.resolveMarketCode(null);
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

        String fromJoin = " FROM branch_inventory bi JOIN branches b ON b.id = bi.branch_id JOIN markets m ON m.id = b.market_id JOIN inventory_items ii ON ii.id = bi.inventory_item_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        // 3-layer stock: single-pass LEFT JOIN on inventory_batches (expired batches excluded from available_qty)
        String sql = """
                SELECT b.code AS branch_code, b.name AS branch_name,
                       ii.id AS inventory_item_id, ii.item_code, ii.name AS item_name, ii.base_unit,
                       bi.on_hand_qty AS physical_qty,
                       bi.reserved_qty,
                       COALESCE(batch_agg.usable_qty, 0) AS usable_qty,
                       COALESCE(batch_agg.expired_qty, 0) AS expired_qty,
                       GREATEST(0, COALESCE(batch_agg.usable_qty, 0) - bi.reserved_qty) AS available_qty,
                       bi.moving_avg_cost, bi.min_stock_threshold
                FROM branch_inventory bi
                JOIN branches b ON b.id = bi.branch_id
                JOIN markets m ON m.id = b.market_id
                JOIN inventory_items ii ON ii.id = bi.inventory_item_id
                LEFT JOIN (
                    SELECT branch_id, inventory_item_id,
                           SUM(remaining_qty) FILTER (WHERE expired_at IS NULL OR expired_at >= CURRENT_DATE) AS usable_qty,
                           SUM(remaining_qty) FILTER (WHERE expired_at < CURRENT_DATE) AS expired_qty
                    FROM inventory_batches
                    WHERE remaining_qty > 0
                    GROUP BY branch_id, inventory_item_id
                ) batch_agg ON batch_agg.branch_id = bi.branch_id AND batch_agg.inventory_item_id = bi.inventory_item_id
                """ + where + " ORDER BY b.code, ii.item_code LIMIT ? OFFSET ?";

        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/batches")
    public ApiResponse<PageResponse<Map<String, Object>>> batches(
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) Boolean expiredOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("INVENTORY.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE ib.remaining_qty > 0");
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        if (Boolean.TRUE.equals(expiredOnly)) {
            where.append(" AND ib.expired_at < CURRENT_DATE");
        }

        String fromJoin = " FROM inventory_batches ib JOIN branches b ON b.id = ib.branch_id JOIN inventory_items ii ON ii.id = ib.inventory_item_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = """
                SELECT ib.id, ib.batch_code, b.code AS branch_code, ii.item_code, ii.name AS item_name,
                       ib.received_at, ib.expired_at, ib.remaining_qty, ib.import_unit_cost, ib.status,
                       (ib.expired_at IS NOT NULL AND ib.expired_at < CURRENT_DATE) AS is_expired
                """ + fromJoin + where + " ORDER BY ib.expired_at ASC NULLS LAST, ib.received_at ASC LIMIT ? OFFSET ?";

        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/receipts")
    public ApiResponse<PageResponse<Map<String, Object>>> receipts(
            @RequestParam(required = false) String branchCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("INVENTORY.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        String fromJoin = " FROM inventory_transactions it JOIN branches b ON b.id = it.branch_id JOIN inventory_items ii ON ii.id = it.inventory_item_id ";
        Long total = params.isEmpty()
                ? fastQueryService.estimatedRowCount("inventory_transactions")
                : jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = "SELECT it.*, b.code AS branch_code, ii.item_code, ii.name AS item_name" +
                fromJoin + where + " ORDER BY it.created_at DESC LIMIT ? OFFSET ?";
        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/transfers")
    public ApiResponse<List<Map<String, Object>>> transfers() {
        scopeContext.requirePermission("INVENTORY.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM stock_transfers ORDER BY created_at DESC LIMIT 100"));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng lịch sử kho (INVENTORY).");
    }
}
