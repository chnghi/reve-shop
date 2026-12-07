package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@RequestMapping("/api/admin/inventory")
public class AdminInventoryController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;

    public AdminInventoryController(JdbcTemplate jdbc, ScopeContext scopeContext) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
    }

    @GetMapping("/stock")
    public ApiResponse<PageResponse<Map<String, Object>>> stock(
            @RequestParam(required = false) String branchCode,
            @RequestParam(required = false) String q,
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
        if (q != null && !q.isBlank()) {
            where.append(" AND (ii.item_code ILIKE ? OR ii.name ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
        }

        String fromJoin = " FROM branch_inventory bi JOIN branches b ON b.id = bi.branch_id JOIN markets m ON m.id = b.market_id JOIN inventory_items ii ON ii.id = bi.inventory_item_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = """
                SELECT bi.branch_id, b.code AS branch_code, b.name AS branch_name, m.code AS market_code,
                       ii.id AS inventory_item_id, ii.item_code, ii.name AS item_name, ii.base_unit,
                       bi.on_hand_qty AS physical_qty,
                       bi.reserved_qty,
                       COALESCE(batch_agg.usable_qty, 0) AS usable_qty,
                       COALESCE(batch_agg.expired_qty, 0) AS expired_qty,
                       GREATEST(0, COALESCE(batch_agg.usable_qty, bi.on_hand_qty) - bi.reserved_qty) AS available_qty,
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
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE ib.remaining_qty > 0");
        List<Object> params = new ArrayList<>();
        if (effectiveMarket != null) {
            where.append(" AND m.code = ?");
            params.add(effectiveMarket);
        }
        if (effectiveBranch != null) {
            where.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        if (Boolean.TRUE.equals(expiredOnly)) {
            where.append(" AND ib.expired_at < CURRENT_DATE");
        }

        String fromJoin = " FROM inventory_batches ib JOIN branches b ON b.id = ib.branch_id JOIN markets m ON m.id = b.market_id JOIN inventory_items ii ON ii.id = ib.inventory_item_id ";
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
            @RequestParam(required = false) String txnType,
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
        if (txnType != null && !txnType.isBlank() && !"ALL".equalsIgnoreCase(txnType)) {
            where.append(" AND it.txn_type = ?");
            params.add(txnType.trim().toUpperCase());
        }
        String fromJoin = " FROM inventory_transactions it JOIN branches b ON b.id = it.branch_id JOIN markets m ON m.id = b.market_id JOIN inventory_items ii ON ii.id = it.inventory_item_id ";
        Long total = jdbc.queryForObject("SELECT count(*)" + fromJoin + where, Long.class, params.toArray());

        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = "SELECT it.*, b.code AS branch_code, ii.item_code, ii.name AS item_name" +
                fromJoin + where + " ORDER BY it.created_at DESC, it.id DESC LIMIT ? OFFSET ?";
        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    public record StockAdjustRequest(
            @NotNull Long branchId,
            @NotNull Long inventoryItemId,
            @NotNull BigDecimal quantity,
            BigDecimal unitCost,
            String batchCode,
            String expiredAt,
            String txnType,
            String note
    ) {}

    @PostMapping("/receive")
    @Transactional
    public ApiResponse<Map<String, Object>> receiveStock(@Valid @RequestBody StockAdjustRequest req) {
        scopeContext.requirePermission("INVENTORY.CREATE");
        UserPrincipal actor = scopeContext.currentUser();
        Long branchId = scopeContext.resolveBranchId(req.branchId());
        if (req.quantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Số lượng nhập kho phải lớn hơn 0.");
        }
        BigDecimal unitCost = req.unitCost() == null ? BigDecimal.ZERO : req.unitCost();
        if (unitCost.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("Đơn giá nhập không được âm.");
        }

        Map<String, Object> bi = ensureBranchInventoryRow(branchId, req.inventoryItemId());
        BigDecimal beforeQty = new BigDecimal(String.valueOf(bi.get("on_hand_qty")));
        BigDecimal oldAvg = new BigDecimal(String.valueOf(bi.get("moving_avg_cost")));
        BigDecimal afterQty = beforeQty.add(req.quantity());

        BigDecimal newAvg = afterQty.compareTo(BigDecimal.ZERO) > 0
                ? beforeQty.multiply(oldAvg).add(req.quantity().multiply(unitCost)).divide(afterQty, 4, RoundingMode.HALF_UP)
                : unitCost;

        jdbc.update(
                "UPDATE branch_inventory SET on_hand_qty = ?, moving_avg_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                afterQty, newAvg, branchId, req.inventoryItemId()
        );

        String batchCode = (req.batchCode() == null || req.batchCode().isBlank())
                ? "BATCH-" + System.currentTimeMillis()
                : req.batchCode().trim();
        Long batchId = jdbc.queryForObject(
                """
                INSERT INTO inventory_batches (
                    branch_id, inventory_item_id, batch_code, received_at, expired_at,
                    initial_qty, remaining_qty, import_unit_cost, status
                ) VALUES (?, ?, ?, CURRENT_DATE, ?::date, ?, ?, ?, 'ACTIVE') RETURNING id
                """,
                Long.class,
                branchId, req.inventoryItemId(), batchCode,
                (req.expiredAt() == null || req.expiredAt().isBlank()) ? null : req.expiredAt().trim(),
                req.quantity(), req.quantity(), unitCost
        );

        BigDecimal totalCost = unitCost.multiply(req.quantity()).setScale(2, RoundingMode.HALF_UP);
        jdbc.update(
                """
                INSERT INTO inventory_transactions (
                    branch_id, inventory_item_id, batch_id, txn_type, qty_change, unit_cost, cost_source,
                    total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key, note, created_by, is_simulated
                ) VALUES (?, ?, ?, 'PURCHASE_IN', ?, ?, 'IMPORT_COST', ?, ?, ?, 'STOCK_RECEIVE', ?, ?, ?, ?, false)
                """,
                branchId, req.inventoryItemId(), batchId, req.quantity(), unitCost, totalCost,
                beforeQty, afterQty, batchId, "RCV-" + batchId,
                req.note() == null ? "Nhập kho nguyên liệu" : req.note(), actor.getEmployeeId()
        );

        return ApiResponse.created(Map.of(
                "branchId", branchId,
                "inventoryItemId", req.inventoryItemId(),
                "batchId", batchId,
                "batchCode", batchCode,
                "afterOnHand", afterQty,
                "movingAvgCost", newAvg
        ));
    }

    @PostMapping("/issue")
    @Transactional
    public ApiResponse<Map<String, Object>> issueStock(@Valid @RequestBody StockAdjustRequest req) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        Long branchId = scopeContext.resolveBranchId(req.branchId());
        if (req.quantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Số lượng xuất kho phải lớn hơn 0.");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                branchId, req.inventoryItemId()
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy tồn kho cho nguyên liệu này tại chi nhánh.");
        }
        BigDecimal beforeQty = new BigDecimal(String.valueOf(rows.get(0).get("on_hand_qty")));
        BigDecimal reservedQty = new BigDecimal(String.valueOf(rows.get(0).get("reserved_qty")));
        BigDecimal available = beforeQty.subtract(reservedQty);
        if (available.compareTo(req.quantity()) < 0) {
            throw ApiException.badRequest("Không đủ tồn kho khả dụng để xuất (khả dụng: " + available + ").");
        }

        BigDecimal afterQty = beforeQty.subtract(req.quantity());
        BigDecimal unitCost = new BigDecimal(String.valueOf(rows.get(0).get("moving_avg_cost")));
        BigDecimal totalCost = unitCost.multiply(req.quantity()).setScale(2, RoundingMode.HALF_UP);

        String txnType = normalizeIssueTxnType(req.txnType());
        boolean allowExpired = "WASTE_EXPIRED".equals(txnType) || "WASTE_SPOILAGE".equals(txnType);
        deductBatchesFefo(branchId, req.inventoryItemId(), req.quantity(), allowExpired);

        jdbc.update(
                "UPDATE branch_inventory SET on_hand_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                afterQty, branchId, req.inventoryItemId()
        );
        jdbc.update(
                """
                INSERT INTO inventory_transactions (
                    branch_id, inventory_item_id, txn_type, qty_change, unit_cost, cost_source,
                    total_cost, before_on_hand, after_on_hand, ref_type, idempotency_key, note, created_by, is_simulated
                ) VALUES (?, ?, ?, ?, ?, 'ACTUAL_MOVING_AVG', ?, ?, ?, 'STOCK_ISSUE', ?, ?, ?, false)
                """,
                branchId, req.inventoryItemId(), txnType, req.quantity().negate(), unitCost, totalCost,
                beforeQty, afterQty, "ISS-" + System.currentTimeMillis() + "-" + req.inventoryItemId(),
                req.note() == null ? "Xuất kho / tiêu hao" : req.note(), actor.getEmployeeId()
        );

        return ApiResponse.ok(Map.of(
                "branchId", branchId,
                "inventoryItemId", req.inventoryItemId(),
                "txnType", txnType,
                "afterOnHand", afterQty
        ));
    }

    public record AuditStockRequest(
            @NotNull Long branchId,
            @NotNull Long inventoryItemId,
            @NotNull BigDecimal actualQty,
            String note
    ) {}

    @PostMapping("/audit")
    @Transactional
    public ApiResponse<Map<String, Object>> auditStock(@Valid @RequestBody AuditStockRequest req) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        if (!"SUPER_ADMIN".equals(actor.getRoleCode()) && !actor.hasPermission("INVENTORY_AUDIT")) {
            throw ApiException.forbidden("Thiếu quyền kiểm kê kho (INVENTORY_AUDIT).");
        }
        Long branchId = scopeContext.resolveBranchId(req.branchId());
        if (req.actualQty().compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("Số lượng kiểm kê thực tế không được âm.");
        }

        Map<String, Object> bi = ensureBranchInventoryRow(branchId, req.inventoryItemId());
        BigDecimal beforeQty = new BigDecimal(String.valueOf(bi.get("on_hand_qty")));
        BigDecimal reservedQty = new BigDecimal(String.valueOf(bi.get("reserved_qty")));
        if (req.actualQty().compareTo(reservedQty) < 0) {
            throw ApiException.badRequest("Tồn thực tế sau kiểm kê không thể nhỏ hơn lượng đang giữ chỗ (" + reservedQty + ").");
        }
        BigDecimal diff = req.actualQty().subtract(beforeQty);
        BigDecimal unitCost = new BigDecimal(String.valueOf(bi.get("moving_avg_cost")));

        if (diff.compareTo(BigDecimal.ZERO) != 0) {
            jdbc.update(
                    "UPDATE branch_inventory SET on_hand_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    req.actualQty(), branchId, req.inventoryItemId()
            );
            String txnType = diff.compareTo(BigDecimal.ZERO) > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT";
            BigDecimal totalCost = unitCost.multiply(diff.abs()).setScale(2, RoundingMode.HALF_UP);
            jdbc.update(
                    """
                    INSERT INTO inventory_transactions (
                        branch_id, inventory_item_id, txn_type, qty_change, unit_cost, cost_source,
                        total_cost, before_on_hand, after_on_hand, ref_type, idempotency_key, note, created_by, is_simulated
                    ) VALUES (?, ?, ?, ?, ?, 'ACTUAL_MOVING_AVG', ?, ?, ?, 'STOCK_AUDIT', ?, ?, ?, false)
                    """,
                    branchId, req.inventoryItemId(), txnType, diff, unitCost, totalCost,
                    beforeQty, req.actualQty(), "AUD-" + System.currentTimeMillis() + "-" + req.inventoryItemId(),
                    req.note() == null ? "Điều chỉnh sau kiểm kê" : req.note(), actor.getEmployeeId()
            );
        }

        // Đồng bộ tổng remaining_qty trên inventory_batches khớp với actualQty
        BigDecimal batchTotal = jdbc.queryForObject(
                "SELECT COALESCE(SUM(remaining_qty), 0) FROM inventory_batches WHERE branch_id = ? AND inventory_item_id = ? AND remaining_qty > 0",
                BigDecimal.class, branchId, req.inventoryItemId()
        );
        if (batchTotal == null) batchTotal = BigDecimal.ZERO;
        BigDecimal batchDelta = req.actualQty().subtract(batchTotal);
        if (batchDelta.compareTo(BigDecimal.ZERO) < 0) {
            deductBatchesFefo(branchId, req.inventoryItemId(), batchDelta.abs(), true);
        } else if (batchDelta.compareTo(BigDecimal.ZERO) > 0) {
            jdbc.update(
                    """
                    INSERT INTO inventory_batches (
                        branch_id, inventory_item_id, batch_code, received_at,
                        initial_qty, remaining_qty, import_unit_cost, status
                    ) VALUES (?, ?, ?, CURRENT_DATE, ?, ?, ?, 'ACTIVE')
                    """,
                    branchId, req.inventoryItemId(), "AUD-" + System.currentTimeMillis() + "-" + req.inventoryItemId(),
                    batchDelta, batchDelta, unitCost
            );
        }

        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, branch_id, action, entity_type, entity_id, result_status, reason)
                VALUES (?, ?, ?, 'INVENTORY_AUDIT', 'INVENTORY', ?, 'SUCCESS', ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), branchId, String.valueOf(req.inventoryItemId()),
                "Kiểm kê: " + beforeQty + " -> " + req.actualQty() + (req.note() != null ? " (" + req.note() + ")" : "")
        );

        return ApiResponse.ok(Map.of(
                "branchId", branchId,
                "inventoryItemId", req.inventoryItemId(),
                "beforeQty", beforeQty,
                "actualQty", req.actualQty(),
                "difference", diff
        ));
    }

    @GetMapping("/transfers")
    public ApiResponse<List<Map<String, Object>>> transfers(@RequestParam(required = false) String branchCode) {
        scopeContext.requirePermission("INVENTORY.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        StringBuilder sql = new StringBuilder(
                """
                SELECT st.*, fb.code AS from_branch_code, fb.name AS from_branch_name,
                       tb.code AS to_branch_code, tb.name AS to_branch_name
                FROM stock_transfers st
                JOIN branches fb ON fb.id = st.from_branch_id
                JOIN branches tb ON tb.id = st.to_branch_id
                WHERE 1=1
                """
        );
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            sql.append(" AND (fb.code = ? OR tb.code = ?)");
            params.add(effectiveBranch);
            params.add(effectiveBranch);
        }
        sql.append(" ORDER BY st.created_at DESC LIMIT 100");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    public record TransferItemInput(@NotNull Long inventoryItemId, @NotNull BigDecimal quantity) {}

    public record CreateTransferRequest(
            @NotNull Long fromBranchId,
            @NotNull Long toBranchId,
            String note,
            @NotEmpty List<@Valid TransferItemInput> items
    ) {}

    @PostMapping("/transfers")
    @Transactional
    public ApiResponse<Map<String, Object>> createTransfer(@Valid @RequestBody CreateTransferRequest req) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        if (!"SUPER_ADMIN".equals(actor.getRoleCode()) && !actor.hasPermission("INVENTORY_TRANSFER")) {
            throw ApiException.forbidden("Thiếu quyền điều chuyển kho (INVENTORY_TRANSFER).");
        }
        Long fromBranchId = scopeContext.resolveBranchId(req.fromBranchId());
        Long toBranchId = scopeContext.resolveBranchId(req.toBranchId());
        if (fromBranchId.equals(toBranchId)) {
            throw ApiException.badRequest("Chi nhánh xuất và chi nhánh nhận không được trùng nhau.");
        }

        String code = "TRF-" + System.currentTimeMillis();
        Long transferId = jdbc.queryForObject(
                """
                INSERT INTO stock_transfers (transfer_code, from_branch_id, to_branch_id, status, requested_by, shipped_at, note, is_simulated)
                VALUES (?, ?, ?, 'IN_TRANSIT', ?, CURRENT_TIMESTAMP, ?, false) RETURNING id
                """,
                Long.class, code, fromBranchId, toBranchId, actor.getEmployeeId(), req.note()
        );

        for (TransferItemInput item : req.items()) {
            if (item.quantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest("Số lượng điều chuyển phải lớn hơn 0.");
            }
            List<Map<String, Object>> inv = jdbc.queryForList(
                    "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                    fromBranchId, item.inventoryItemId()
            );
            if (inv.isEmpty()) {
                throw ApiException.badRequest("Chi nhánh xuất chưa có tồn kho cho vật tư #" + item.inventoryItemId());
            }
            BigDecimal before = new BigDecimal(String.valueOf(inv.get(0).get("on_hand_qty")));
            BigDecimal reserved = new BigDecimal(String.valueOf(inv.get(0).get("reserved_qty")));
            BigDecimal available = before.subtract(reserved);
            if (available.compareTo(item.quantity()) < 0) {
                throw ApiException.badRequest("Không đủ tồn khả dụng để điều chuyển vật tư #" + item.inventoryItemId());
            }
            BigDecimal fallbackUnitCost = new BigDecimal(String.valueOf(inv.get(0).get("moving_avg_cost")));
            BigDecimal after = before.subtract(item.quantity());

            List<Map<String, Object>> batches = jdbc.queryForList(
                    """
                    SELECT id, remaining_qty, import_unit_cost
                    FROM inventory_batches
                    WHERE branch_id = ? AND inventory_item_id = ? AND remaining_qty > 0
                      AND (expired_at IS NULL OR expired_at >= CURRENT_DATE)
                    ORDER BY expired_at ASC NULLS LAST, received_at ASC, id ASC
                    FOR UPDATE
                    """,
                    fromBranchId, item.inventoryItemId()
            );
            BigDecimal remaining = item.quantity();
            BigDecimal totalCost = BigDecimal.ZERO;
            for (Map<String, Object> b : batches) {
                if (remaining.compareTo(BigDecimal.ZERO) <= 0) break;
                Long batchId = ((Number) b.get("id")).longValue();
                BigDecimal batchQty = new BigDecimal(String.valueOf(b.get("remaining_qty")));
                BigDecimal batchCost = b.get("import_unit_cost") != null
                        ? new BigDecimal(String.valueOf(b.get("import_unit_cost")))
                        : fallbackUnitCost;
                BigDecimal take = remaining.min(batchQty);
                jdbc.update(
                        "UPDATE inventory_batches SET remaining_qty = remaining_qty - ?, status = CASE WHEN remaining_qty - ? <= 0 THEN 'DEPLETED' ELSE status END WHERE id = ?",
                        take, take, batchId
                );
                jdbc.update(
                        "INSERT INTO stock_transfer_items (transfer_id, inventory_item_id, source_batch_id, qty_transferred, transfer_unit_cost) VALUES (?, ?, ?, ?, ?)",
                        transferId, item.inventoryItemId(), batchId, take, batchCost
                );
                totalCost = totalCost.add(batchCost.multiply(take));
                remaining = remaining.subtract(take);
            }
            if (remaining.compareTo(BigDecimal.ZERO) > 0) {
                throw ApiException.badRequest("Không đủ lô hàng còn hạn sử dụng để điều chuyển vật tư #" + item.inventoryItemId() + " (thiếu " + remaining + ").");
            }
            totalCost = totalCost.setScale(2, RoundingMode.HALF_UP);
            BigDecimal avgTxnCost = item.quantity().compareTo(BigDecimal.ZERO) > 0
                    ? totalCost.divide(item.quantity(), 4, RoundingMode.HALF_UP)
                    : fallbackUnitCost;

            jdbc.update(
                    "UPDATE branch_inventory SET on_hand_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    after, fromBranchId, item.inventoryItemId()
            );
            jdbc.update(
                    """
                    INSERT INTO inventory_transactions (
                        branch_id, inventory_item_id, txn_type, qty_change, unit_cost, cost_source,
                        total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key, note, created_by, is_simulated
                    ) VALUES (?, ?, 'TRANSFER_OUT', ?, ?, 'ACTUAL_MOVING_AVG', ?, ?, ?, 'STOCK_TRANSFER', ?, ?, ?, ?, false)
                    """,
                    fromBranchId, item.inventoryItemId(), item.quantity().negate(), avgTxnCost, totalCost,
                    before, after, transferId, "TRF-OUT-" + transferId + "-" + item.inventoryItemId(),
                    "Xuất điều chuyển " + code, actor.getEmployeeId()
            );
        }

        return ApiResponse.created(Map.of("id", transferId, "transferCode", code, "status", "IN_TRANSIT"));
    }

    @PatchMapping("/transfers/{id}/complete")
    @Transactional
    public ApiResponse<Map<String, Object>> completeTransfer(@PathVariable Long id) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM stock_transfers WHERE id = ? FOR UPDATE", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy phiếu điều chuyển #" + id);
        Map<String, Object> trf = rows.get(0);
        if (!"IN_TRANSIT".equals(String.valueOf(trf.get("status")))) {
            throw ApiException.badRequest("Phiếu điều chuyển không ở trạng thái IN_TRANSIT.");
        }
        Long fromBranchId = ((Number) trf.get("from_branch_id")).longValue();
        Long toBranchId = ((Number) trf.get("to_branch_id")).longValue();
        scopeContext.assertBranchInScope(fromBranchId);
        scopeContext.assertBranchInScope(toBranchId);
        String code = String.valueOf(trf.get("transfer_code"));

        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT sti.*, sb.batch_code AS src_batch_code, sb.expired_at AS src_expired_at,
                       sb.received_at AS src_received_at, sb.import_unit_cost AS src_import_unit_cost
                FROM stock_transfer_items sti
                LEFT JOIN inventory_batches sb ON sb.id = sti.source_batch_id
                WHERE sti.transfer_id = ?
                ORDER BY sti.id
                """,
                id
        );
        for (Map<String, Object> it : items) {
            Long transferItemId = ((Number) it.get("id")).longValue();
            Long itemId = ((Number) it.get("inventory_item_id")).longValue();
            BigDecimal qty = new BigDecimal(String.valueOf(it.get("qty_transferred")));
            BigDecimal unitCost = it.get("src_import_unit_cost") != null
                    ? new BigDecimal(String.valueOf(it.get("src_import_unit_cost")))
                    : new BigDecimal(String.valueOf(it.get("transfer_unit_cost")));
            Map<String, Object> dest = ensureBranchInventoryRow(toBranchId, itemId);
            BigDecimal before = new BigDecimal(String.valueOf(dest.get("on_hand_qty")));
            BigDecimal oldAvg = new BigDecimal(String.valueOf(dest.get("moving_avg_cost")));
            BigDecimal after = before.add(qty);
            BigDecimal newAvg = after.compareTo(BigDecimal.ZERO) > 0
                    ? before.multiply(oldAvg).add(qty.multiply(unitCost)).divide(after, 4, RoundingMode.HALF_UP)
                    : unitCost;

            jdbc.update(
                    "UPDATE branch_inventory SET on_hand_qty = ?, moving_avg_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    after, newAvg, toBranchId, itemId
            );
            String baseBatchCode = it.get("src_batch_code") != null
                    ? String.valueOf(it.get("src_batch_code"))
                    : ("TRF-" + code + "-" + itemId);
            Integer existsCode = jdbc.queryForObject(
                    "SELECT count(*) FROM inventory_batches WHERE branch_id = ? AND inventory_item_id = ? AND batch_code = ?",
                    Integer.class, toBranchId, itemId, baseBatchCode
            );
            String destBatchCode = (existsCode != null && existsCode > 0) ? (baseBatchCode + "-T" + transferItemId) : baseBatchCode;
            Object receivedAt = it.get("src_received_at");
            Object expiredAt = it.get("src_expired_at");
            jdbc.update(
                    """
                    INSERT INTO inventory_batches (
                        branch_id, inventory_item_id, transfer_item_id, batch_code, received_at, expired_at,
                        initial_qty, remaining_qty, import_unit_cost, status
                    ) VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?, ?, ?, ?, 'ACTIVE')
                    """,
                    toBranchId, itemId, transferItemId, destBatchCode, receivedAt, expiredAt, qty, qty, unitCost
            );
            jdbc.update(
                    """
                    INSERT INTO inventory_transactions (
                        branch_id, inventory_item_id, txn_type, qty_change, unit_cost, cost_source,
                        total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key, note, created_by, is_simulated
                    ) VALUES (?, ?, 'TRANSFER_IN', ?, ?, 'ACTUAL_MOVING_AVG', ?, ?, ?, 'STOCK_TRANSFER', ?, ?, ?, ?, false)
                    """,
                    toBranchId, itemId, qty, unitCost, unitCost.multiply(qty).setScale(2, RoundingMode.HALF_UP),
                    before, after, id, "TRF-IN-" + id + "-" + transferItemId,
                    "Nhận điều chuyển " + code, actor.getEmployeeId()
            );
        }

        jdbc.update(
                "UPDATE stock_transfers SET status = 'COMPLETED', approved_by = ?, received_at = CURRENT_TIMESTAMP WHERE id = ?",
                actor.getEmployeeId(), id
        );
        return ApiResponse.ok(Map.of("id", id, "transferCode", code, "status", "COMPLETED"));
    }

    @GetMapping("/items")
    public ApiResponse<List<Map<String, Object>>> listInventoryItems(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String itemType,
            @RequestParam(required = false) Boolean activeOnly
    ) {
        scopeContext.requirePermission("INVENTORY.VIEW");
        StringBuilder sql = new StringBuilder(
                """
                SELECT ii.*, s.code AS default_supplier_code, s.name AS default_supplier_name,
                       (SELECT iuc.to_base_factor FROM item_unit_conversions iuc
                        WHERE iuc.inventory_item_id = ii.id AND iuc.from_unit = ii.purchase_unit
                        ORDER BY iuc.is_default_purchase DESC, iuc.id ASC LIMIT 1) AS purchase_to_base_factor
                FROM inventory_items ii
                LEFT JOIN suppliers s ON s.id = ii.default_supplier_id
                WHERE 1=1
                """
        );
        List<Object> params = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            sql.append(" AND (ii.item_code ILIKE ? OR ii.name ILIKE ?)");
            String kw = "%" + q.trim() + "%";
            params.add(kw);
            params.add(kw);
        }
        if (itemType != null && !itemType.isBlank() && !"ALL".equalsIgnoreCase(itemType)) {
            sql.append(" AND ii.item_type = ?");
            params.add(itemType.trim().toUpperCase());
        }
        if (Boolean.TRUE.equals(activeOnly)) {
            sql.append(" AND ii.is_active = true");
        }
        sql.append(" ORDER BY ii.id ASC");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @PostMapping("/items")
    @Transactional
    public ApiResponse<Map<String, Object>> createInventoryItem(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("INVENTORY.CREATE");
        String itemCode = body.get("itemCode") != null ? String.valueOf(body.get("itemCode")).trim().toUpperCase() : "";
        String name = body.get("name") != null ? String.valueOf(body.get("name")).trim() : "";
        if (itemCode.isBlank() || name.isBlank()) {
            throw ApiException.badRequest("Mã vật tư (itemCode) và tên vật tư (name) là bắt buộc.");
        }
        String itemType = String.valueOf(body.getOrDefault("itemType", "RAW_MATERIAL")).trim().toUpperCase();
        if (!Set.of("RAW_MATERIAL", "PACKAGING", "PACKAGED_GOOD", "ACCESSORY", "BAKERY_GOOD").contains(itemType)) {
            throw ApiException.badRequest("itemType không hợp lệ.");
        }
        String baseUnit = String.valueOf(body.getOrDefault("baseUnit", "g")).trim();
        String purchaseUnit = String.valueOf(body.getOrDefault("purchaseUnit", baseUnit)).trim();
        boolean trackExpiry = body.get("trackExpiry") == null || Boolean.TRUE.equals(body.get("trackExpiry"));
        BigDecimal minStock = body.get("defaultMinStock") != null
                ? new BigDecimal(String.valueOf(body.get("defaultMinStock")))
                : BigDecimal.ZERO;
        if (minStock.compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("Mức tồn tối thiểu không được âm.");
        }
        Long defaultSupplierId = body.get("defaultSupplierId") != null && !String.valueOf(body.get("defaultSupplierId")).isBlank()
                ? ((Number) body.get("defaultSupplierId")).longValue() : null;

        Long id = jdbc.queryForObject(
                """
                INSERT INTO inventory_items (
                    item_code, name, item_type, base_unit, purchase_unit,
                    default_supplier_id, track_expiry, default_min_stock, is_active
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, true) RETURNING id
                """,
                Long.class, itemCode, name, itemType, baseUnit, purchaseUnit, defaultSupplierId, trackExpiry, minStock
        );
        if (body.get("conversionFactor") != null) {
            BigDecimal factor = new BigDecimal(String.valueOf(body.get("conversionFactor")));
            if (factor.compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest("Hệ số quy đổi đơn vị phải lớn hơn 0.");
            }
            jdbc.update(
                    "INSERT INTO item_unit_conversions (inventory_item_id, from_unit, to_base_factor, is_default_purchase) VALUES (?, ?, ?, true)",
                    id, purchaseUnit, factor
            );
        }
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM inventory_items WHERE id = ?", id));
    }

    @PutMapping("/items/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateInventoryItem(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        List<Map<String, Object>> existing = jdbc.queryForList("SELECT * FROM inventory_items WHERE id = ?", id);
        if (existing.isEmpty()) throw ApiException.notFound("Không tìm thấy vật tư #" + id);
        if (body.get("defaultMinStock") != null) {
            BigDecimal minStock = new BigDecimal(String.valueOf(body.get("defaultMinStock")));
            if (minStock.compareTo(BigDecimal.ZERO) < 0) {
                throw ApiException.badRequest("Mức tồn tối thiểu không được âm.");
            }
        }
        if (body.get("itemType") != null) {
            String it = String.valueOf(body.get("itemType")).trim().toUpperCase();
            if (!Set.of("RAW_MATERIAL", "PACKAGING", "PACKAGED_GOOD", "ACCESSORY", "BAKERY_GOOD").contains(it)) {
                throw ApiException.badRequest("itemType không hợp lệ.");
            }
        }
        int updated = jdbc.update(
                """
                UPDATE inventory_items
                SET name = COALESCE(?, name),
                    item_type = COALESCE(?, item_type),
                    base_unit = COALESCE(?, base_unit),
                    purchase_unit = COALESCE(?, purchase_unit),
                    track_expiry = COALESCE(?, track_expiry),
                    default_min_stock = COALESCE(?, default_min_stock),
                    is_active = COALESCE(?, is_active),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                body.get("name"),
                body.get("itemType") != null ? String.valueOf(body.get("itemType")).trim().toUpperCase() : null,
                body.get("baseUnit"),
                body.get("purchaseUnit"),
                body.get("trackExpiry"),
                body.get("defaultMinStock") != null ? new BigDecimal(String.valueOf(body.get("defaultMinStock"))) : null,
                body.get("isActive"),
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy vật tư #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM inventory_items WHERE id = ?", id));
    }

    @PostMapping("/batches/{id}/dispose")
    @Transactional
    public ApiResponse<Map<String, Object>> disposeBatch(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> batches = jdbc.queryForList("SELECT * FROM inventory_batches WHERE id = ? FOR UPDATE", id);
        if (batches.isEmpty()) throw ApiException.notFound("Không tìm thấy lô hàng #" + id);
        Map<String, Object> b = batches.get(0);
        Long branchId = ((Number) b.get("branch_id")).longValue();
        scopeContext.assertBranchInScope(branchId);
        Long itemId = ((Number) b.get("inventory_item_id")).longValue();
        BigDecimal remaining = new BigDecimal(String.valueOf(b.get("remaining_qty")));
        if (remaining.compareTo(BigDecimal.ZERO) <= 0 || "DISPOSED".equals(b.get("status"))) {
            throw ApiException.conflict("Lô hàng đã xuất hủy hoặc hết số lượng tồn.");
        }
        BigDecimal reqQty = (body != null && body.get("qty") != null)
                ? new BigDecimal(String.valueOf(body.get("qty")))
                : remaining;
        if (reqQty.compareTo(BigDecimal.ZERO) <= 0 || reqQty.compareTo(remaining) > 0) {
            throw ApiException.badRequest("Số lượng xuất hủy không hợp lệ.");
        }

        List<Map<String, Object>> inv = jdbc.queryForList(
                "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                branchId, itemId
        );
        if (inv.isEmpty()) throw ApiException.notFound("Không tìm thấy tồn kho chi nhánh.");
        BigDecimal before = new BigDecimal(String.valueOf(inv.get(0).get("on_hand_qty")));
        BigDecimal reserved = new BigDecimal(String.valueOf(inv.get(0).get("reserved_qty")));
        if (before.subtract(reserved).compareTo(reqQty) < 0) {
            throw ApiException.badRequest("Không thể xuất hủy phần tồn kho đang được giữ chỗ cho đơn hàng.");
        }
        BigDecimal after = before.subtract(reqQty);
        BigDecimal unitCost = b.get("import_unit_cost") != null
                ? new BigDecimal(String.valueOf(b.get("import_unit_cost")))
                : new BigDecimal(String.valueOf(inv.get(0).get("moving_avg_cost")));
        BigDecimal newBatchRem = remaining.subtract(reqQty);
        String nextStatus = newBatchRem.compareTo(BigDecimal.ZERO) == 0 ? "DISPOSED" : String.valueOf(b.get("status"));

        jdbc.update("UPDATE inventory_batches SET remaining_qty = ?, status = ? WHERE id = ?", newBatchRem, nextStatus, id);
        jdbc.update("UPDATE branch_inventory SET on_hand_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                after, branchId, itemId);

        String txnType = (b.get("expired_at") != null && java.time.LocalDate.parse(String.valueOf(b.get("expired_at"))).isBefore(java.time.LocalDate.now()))
                ? "WASTE_EXPIRED" : "WASTE_SPOILAGE";
        String reason = body != null && body.get("reason") != null ? String.valueOf(body.get("reason")) : "Xuất hủy lô hàng";
        jdbc.update(
                """
                INSERT INTO inventory_transactions (
                    branch_id, inventory_item_id, batch_id, txn_type, qty_change, unit_cost, cost_source,
                    total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key, note, created_by, is_simulated
                ) VALUES (?, ?, ?, ?, ?, ?, 'IMPORT_COST', ?, ?, ?, 'BATCH_DISPOSE', ?, ?, ?, ?, false)
                """,
                branchId, itemId, id, txnType, reqQty.negate(), unitCost,
                unitCost.multiply(reqQty).setScale(2, RoundingMode.HALF_UP),
                before, after, id, "DISPOSE-" + id + "-" + System.currentTimeMillis(), reason, actor.getEmployeeId()
        );
        return ApiResponse.ok(Map.of("batchId", id, "disposedQty", reqQty, "status", nextStatus, "afterOnHand", after));
    }

    @GetMapping("/recipes")
    public ApiResponse<List<Map<String, Object>>> recipes() {
        scopeContext.requirePermission("INVENTORY.VIEW");
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT r.id AS recipe_id, r.target_type, r.product_sku_id, ps.sku_code,
                       ps.display_label AS size_label, p.name AS product_name, r.topping_id,
                       r.version, r.portion_note, r.is_active,
                       ri.inventory_item_id, ii.item_code, ii.name AS ingredient_name, ii.base_unit,
                       ri.qty_per_portion, ri.waste_factor, ri.option_condition
                FROM recipes r
                JOIN recipe_items ri ON ri.recipe_id = r.id
                JOIN inventory_items ii ON ii.id = ri.inventory_item_id
                LEFT JOIN product_skus ps ON ps.id = r.product_sku_id
                LEFT JOIN products p ON p.id = ps.product_id
                WHERE r.is_active = true
                ORDER BY r.id, ri.id
                """
        ));
    }

    @PostMapping("/recipes")
    @Transactional
    public ApiResponse<Map<String, Object>> createRecipe(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("INVENTORY.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        String targetType = String.valueOf(body.getOrDefault("targetType", "SKU")).trim().toUpperCase();
        if (!Set.of("SKU", "TOPPING").contains(targetType)) {
            throw ApiException.badRequest("targetType phải là SKU hoặc TOPPING.");
        }
        Long productSkuId = "SKU".equals(targetType) && body.get("productSkuId") != null
                ? ((Number) body.get("productSkuId")).longValue() : null;
        String toppingId = "TOPPING".equals(targetType) && body.get("toppingId") != null
                ? String.valueOf(body.get("toppingId")).trim() : null;
        if (("SKU".equals(targetType) && productSkuId == null) || ("TOPPING".equals(targetType) && (toppingId == null || toppingId.isBlank()))) {
            throw ApiException.badRequest("Thiếu productSkuId hoặc toppingId tương ứng với targetType.");
        }
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) body.get("items");
        if (items == null || items.isEmpty()) {
            throw ApiException.badRequest("Công thức phải có ít nhất 1 thành phần nguyên liệu.");
        }

        Integer maxVer;
        if ("SKU".equals(targetType)) {
            maxVer = jdbc.queryForObject("SELECT COALESCE(MAX(version), 0) FROM recipes WHERE target_type = 'SKU' AND product_sku_id = ?", Integer.class, productSkuId);
            jdbc.update("UPDATE recipes SET is_active = false WHERE target_type = 'SKU' AND product_sku_id = ? AND is_active = true", productSkuId);
        } else {
            maxVer = jdbc.queryForObject("SELECT COALESCE(MAX(version), 0) FROM recipes WHERE target_type = 'TOPPING' AND topping_id = ?", Integer.class, toppingId);
            jdbc.update("UPDATE recipes SET is_active = false WHERE target_type = 'TOPPING' AND topping_id = ? AND is_active = true", toppingId);
        }
        int nextVer = (maxVer == null ? 0 : maxVer) + 1;
        String portionNote = body.get("portionNote") != null ? String.valueOf(body.get("portionNote")) : "Standard portion recipe";

        Long recipeId = jdbc.queryForObject(
                """
                INSERT INTO recipes (target_type, product_sku_id, topping_id, version, portion_note, is_active, created_by)
                VALUES (?, ?, ?, ?, ?, true, ?) RETURNING id
                """,
                Long.class, targetType, productSkuId, toppingId, nextVer, portionNote, actor.getEmployeeId()
        );
        for (Map<String, Object> item : items) {
            Long itemId = ((Number) item.get("inventoryItemId")).longValue();
            BigDecimal qty = new BigDecimal(String.valueOf(item.get("qtyPerPortion")));
            if (qty.compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest("Định lượng nguyên liệu phải lớn hơn 0.");
            }
            BigDecimal waste = item.get("wasteFactor") != null
                    ? new BigDecimal(String.valueOf(item.get("wasteFactor")))
                    : BigDecimal.ONE;
            String cond = item.get("optionCondition") != null ? String.valueOf(item.get("optionCondition")) : "ALWAYS";
            jdbc.update(
                    "INSERT INTO recipe_items (recipe_id, inventory_item_id, qty_per_portion, waste_factor, option_condition) VALUES (?, ?, ?, ?, ?)",
                    recipeId, itemId, qty, waste, cond
            );
        }
        return ApiResponse.created(Map.of("recipeId", recipeId, "version", nextVer, "targetType", targetType));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNotAllowed(@PathVariable Long id) {
        throw ApiException.forbidden("Không cho phép xóa cứng lịch sử kho (INVENTORY).");
    }

    private Map<String, Object> ensureBranchInventoryRow(Long branchId, Long itemId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                branchId, itemId
        );
        if (!rows.isEmpty()) return rows.get(0);
        jdbc.update(
                "INSERT INTO branch_inventory (branch_id, inventory_item_id, on_hand_qty, reserved_qty, moving_avg_cost, min_stock_threshold) VALUES (?, ?, 0, 0, 0, 0)",
                branchId, itemId
        );
        return jdbc.queryForMap(
                "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                branchId, itemId
        );
    }

    private void deductBatchesFefo(Long branchId, Long itemId, BigDecimal qtyToDeduct, boolean allowExpired) {
        BigDecimal remaining = qtyToDeduct;
        String sql = allowExpired
                ? """
                  SELECT id, remaining_qty
                  FROM inventory_batches
                  WHERE branch_id = ? AND inventory_item_id = ? AND remaining_qty > 0
                  ORDER BY (expired_at IS NOT NULL AND expired_at < CURRENT_DATE) ASC, expired_at ASC NULLS LAST, received_at ASC, id ASC
                  FOR UPDATE
                  """
                : """
                  SELECT id, remaining_qty
                  FROM inventory_batches
                  WHERE branch_id = ? AND inventory_item_id = ? AND remaining_qty > 0
                    AND (expired_at IS NULL OR expired_at >= CURRENT_DATE)
                  ORDER BY expired_at ASC NULLS LAST, received_at ASC, id ASC
                  FOR UPDATE
                  """;
        List<Map<String, Object>> batches = jdbc.queryForList(sql, branchId, itemId);
        for (Map<String, Object> b : batches) {
            if (remaining.compareTo(BigDecimal.ZERO) <= 0) break;
            Long batchId = ((Number) b.get("id")).longValue();
            BigDecimal batchQty = new BigDecimal(String.valueOf(b.get("remaining_qty")));
            BigDecimal take = remaining.min(batchQty);
            jdbc.update(
                    "UPDATE inventory_batches SET remaining_qty = remaining_qty - ?, status = CASE WHEN remaining_qty - ? <= 0 THEN 'DEPLETED' ELSE status END WHERE id = ?",
                    take, take, batchId
            );
            remaining = remaining.subtract(take);
        }
        if (remaining.compareTo(BigDecimal.ZERO) > 0) {
            throw ApiException.badRequest("Không đủ lô hàng hợp lệ cho vật tư #" + itemId + " (thiếu " + remaining + ").");
        }
    }

    private String normalizeIssueTxnType(String raw) {
        if (raw == null || raw.isBlank()) return "ADJUSTMENT_OUT";
        String up = raw.trim().toUpperCase();
        return switch (up) {
            case "WASTE_EXPIRED", "WASTE_SPOILAGE", "WASTE_CANCEL_PREPARED", "SALE_EXPORT", "ADJUSTMENT_OUT" -> up;
            default -> "ADJUSTMENT_OUT";
        };
    }
}
