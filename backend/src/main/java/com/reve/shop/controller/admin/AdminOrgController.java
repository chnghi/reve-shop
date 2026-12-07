package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import com.reve.shop.security.UserPrincipal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminOrgController {

    private final JdbcTemplate jdbc;
    private final ScopeContext scopeContext;

    public AdminOrgController(JdbcTemplate jdbc, ScopeContext scopeContext) {
        this.jdbc = jdbc;
        this.scopeContext = scopeContext;
    }

    @GetMapping("/suppliers")
    public ApiResponse<List<Map<String, Object>>> suppliers() {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        return ApiResponse.ok(jdbc.queryForList("SELECT * FROM suppliers ORDER BY id"));
    }

    @GetMapping("/suppliers/{id}/purchase-orders")
    public ApiResponse<List<Map<String, Object>>> supplierPurchaseOrders(@PathVariable Long id) {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT po.*, b.code AS branch_code, b.name AS branch_name
                FROM purchase_orders po
                JOIN branches b ON b.id = po.branch_id
                WHERE po.supplier_id = ?
                ORDER BY po.ordered_at DESC
                LIMIT 100
                """,
                id
        ));
    }

    @GetMapping("/branches")
    public ApiResponse<List<Map<String, Object>>> branches(@RequestParam(required = false) String marketCode) {
        scopeContext.requirePermission("BRANCHES.VIEW");
        String effectiveMarket = scopeContext.resolveMarketCode(marketCode);
        String effectiveBranch = scopeContext.resolveBranchCode(null);

        StringBuilder sql = new StringBuilder(
                """
                SELECT b.*, m.code AS market_code, m.name AS market_name
                FROM branches b
                JOIN markets m ON m.id = b.market_id
                WHERE 1=1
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
        sql.append(" ORDER BY b.id");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/branches/{code}/delivery-policy")
    public ApiResponse<List<Map<String, Object>>> deliveryPolicy(@PathVariable String code) {
        scopeContext.requirePermission("BRANCHES.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(code);
        return ApiResponse.ok(jdbc.queryForList(
                """
                SELECT bdz.*
                FROM branch_delivery_zones bdz
                JOIN branches b ON b.id = bdz.branch_id
                WHERE b.code = ?
                """,
                effectiveBranch != null ? effectiveBranch : code
        ));
    }

    @GetMapping("/employees")
    public ApiResponse<PageResponse<Map<String, Object>>> employees(
            @RequestParam(required = false) String branchCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        scopeContext.requirePermission("EMPLOYEES.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            where.append("""
                     AND EXISTS (
                         SELECT 1 FROM employee_branch_assignments eba
                         JOIN branches b ON b.id = eba.branch_id
                         WHERE eba.employee_id = e.id AND eba.is_primary = true AND b.code = ?
                     )
                    """);
            params.add(effectiveBranch);
        }

        Long total = jdbc.queryForObject("SELECT count(*) FROM employees e" + where, Long.class, params.toArray());
        List<Object> qParams = new ArrayList<>(params);
        qParams.add(safeSize);
        qParams.add(safePage * safeSize);

        String sql = """
                SELECT e.id, e.employee_code, e.full_name, e.phone, e.email, e.job_title,
                       e.employment_type, e.hire_date, e.status,
                       (SELECT b.code FROM employee_branch_assignments eba
                        JOIN branches b ON b.id = eba.branch_id
                        WHERE eba.employee_id = e.id AND eba.is_primary = true LIMIT 1) AS branch_code
                FROM employees e
                """ + where + " ORDER BY e.id LIMIT ? OFFSET ?";
        return ApiResponse.ok(PageResponse.of(jdbc.queryForList(sql, qParams.toArray()), safePage, safeSize, total == null ? 0 : total));
    }

    @GetMapping("/shifts")
    public ApiResponse<List<Map<String, Object>>> shifts(@RequestParam(required = false) String branchCode) {
        scopeContext.requirePermission("EMPLOYEES.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        StringBuilder sql = new StringBuilder(
                "SELECT ws.*, b.code AS branch_code FROM work_shifts ws JOIN branches b ON b.id = ws.branch_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            sql.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        sql.append(" ORDER BY ws.shift_date DESC LIMIT 100");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/attendance")
    public ApiResponse<List<Map<String, Object>>> attendance(@RequestParam(required = false) String branchCode) {
        scopeContext.requirePermission("EMPLOYEES.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        StringBuilder sql = new StringBuilder(
                """
                SELECT esl.*, e.employee_code, e.full_name, b.code AS branch_code
                FROM employee_shift_logs esl
                JOIN employees e ON e.id = esl.employee_id
                JOIN work_shifts ws ON ws.id = esl.work_shift_id
                JOIN branches b ON b.id = ws.branch_id
                WHERE 1=1
                """
        );
        List<Object> params = new ArrayList<>();
        if (effectiveBranch != null) {
            sql.append(" AND b.code = ?");
            params.add(effectiveBranch);
        }
        sql.append(" ORDER BY esl.id DESC LIMIT 100");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @PatchMapping("/branches/{id}/status")
    public ApiResponse<Map<String, Object>> toggleBranchStatus(@PathVariable Long id) {
        scopeContext.requirePermission("BRANCHES.EDIT");
        scopeContext.resolveBranchId(id);
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, code, status FROM branches WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy chi nhánh #" + id);
        String current = String.valueOf(rows.get(0).get("status"));
        String next = "ACTIVE".equalsIgnoreCase(current) ? "INACTIVE" : "ACTIVE";
        jdbc.update("UPDATE branches SET status = ? WHERE id = ?", next, id);
        return ApiResponse.ok(Map.of("id", id, "code", rows.get(0).get("code"), "status", next));
    }

    @PatchMapping("/employees/{id}/status")
    public ApiResponse<Map<String, Object>> updateEmployeeStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        scopeContext.requirePermission("EMPLOYEES.EDIT");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, status FROM employees WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy nhân viên #" + id);
        String next = body != null && body.get("status") != null
                ? String.valueOf(body.get("status")).trim().toUpperCase()
                : "TERMINATED";
        jdbc.update("UPDATE employees SET status = ? WHERE id = ?", next, id);
        return ApiResponse.ok(Map.of("id", id, "status", next));
    }

    @GetMapping("/suppliers/{id}")
    public ApiResponse<Map<String, Object>> supplierDetail(@PathVariable Long id) {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM suppliers WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy nhà cung cấp #" + id);
        Map<String, Object> supplier = new java.util.LinkedHashMap<>(rows.get(0));
        List<Map<String, Object>> pos = jdbc.queryForList(
                """
                SELECT po.*, b.code AS branch_code, b.name AS branch_name
                FROM purchase_orders po
                JOIN branches b ON b.id = po.branch_id
                WHERE po.supplier_id = ?
                ORDER BY po.created_at DESC
                LIMIT 100
                """,
                id
        );
        supplier.put("purchaseOrders", pos);
        return ApiResponse.ok(supplier);
    }

    @PostMapping("/suppliers")
    public ApiResponse<Map<String, Object>> createSupplier(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SUPPLIERS.EDIT");
        String code = body.get("code") != null ? String.valueOf(body.get("code")).trim().toUpperCase() : "";
        String name = body.get("name") != null ? String.valueOf(body.get("name")).trim() : "";
        if (code.isBlank() || name.isBlank()) {
            throw ApiException.badRequest("Mã và tên nhà cung cấp là bắt buộc.");
        }
        Long id = jdbc.queryForObject(
                "INSERT INTO suppliers (code, name, contact_name, phone, email, address, is_active) VALUES (?, ?, ?, ?, ?, ?, true) RETURNING id",
                Long.class, code, name, body.get("contactName"), body.get("phone"), body.get("email"), body.get("address")
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM suppliers WHERE id = ?", id));
    }

    @PutMapping("/suppliers/{id}")
    public ApiResponse<Map<String, Object>> updateSupplier(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SUPPLIERS.EDIT");
        int updated = jdbc.update(
                """
                UPDATE suppliers
                SET name = COALESCE(?, name),
                    contact_name = COALESCE(?, contact_name),
                    phone = COALESCE(?, phone),
                    email = COALESCE(?, email),
                    address = COALESCE(?, address),
                    is_active = COALESCE(?, is_active),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                body.get("name"), body.get("contactName"), body.get("phone"), body.get("email"),
                body.get("address"), body.get("isActive"), id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy nhà cung cấp #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM suppliers WHERE id = ?", id));
    }

    @PatchMapping("/suppliers/{id}/status")
    public ApiResponse<Map<String, Object>> toggleSupplierStatus(@PathVariable Long id) {
        scopeContext.requirePermission("SUPPLIERS.EDIT");
        int updated = jdbc.update(
                "UPDATE suppliers SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy nhà cung cấp #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM suppliers WHERE id = ?", id));
    }

    @DeleteMapping("/suppliers/{id}")
    public ApiResponse<Void> deleteSupplier(@PathVariable Long id) {
        scopeContext.requirePermission("SUPPLIERS.EDIT");
        Integer refs = jdbc.queryForObject(
                "SELECT (SELECT count(*) FROM purchase_orders WHERE supplier_id = ?) + (SELECT count(*) FROM inventory_items WHERE default_supplier_id = ?)",
                Integer.class, id, id
        );
        if (refs != null && refs > 0) {
            throw ApiException.conflict("Không thể xóa nhà cung cấp đã phát sinh phiếu nhập hoặc vật tư liên kết.");
        }
        int deleted = jdbc.update("DELETE FROM suppliers WHERE id = ?", id);
        if (deleted == 0) throw ApiException.notFound("Không tìm thấy nhà cung cấp #" + id);
        return ApiResponse.ok(null);
    }

    @GetMapping("/purchase-orders")
    public ApiResponse<List<Map<String, Object>>> listPurchaseOrders(@RequestParam(required = false) String branchCode) {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        StringBuilder sql = new StringBuilder(
                """
                SELECT po.*, s.name AS supplier_name, b.code AS branch_code, b.name AS branch_name, m.code AS market_code,
                       (SELECT count(*) FROM purchase_order_items poi WHERE poi.po_id = po.id) AS total_items
                FROM purchase_orders po
                JOIN suppliers s ON s.id = po.supplier_id
                JOIN branches b ON b.id = po.branch_id
                JOIN markets m ON m.id = b.market_id
                WHERE 1=1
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
        sql.append(" ORDER BY po.created_at DESC LIMIT 100");
        return ApiResponse.ok(jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/purchase-orders/{id}")
    public ApiResponse<Map<String, Object>> getPurchaseOrderDetail(@PathVariable Long id) {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT po.*, s.code AS supplier_code, s.name AS supplier_name, b.code AS branch_code, b.name AS branch_name
                FROM purchase_orders po
                JOIN suppliers s ON s.id = po.supplier_id
                JOIN branches b ON b.id = po.branch_id
                WHERE po.id = ?
                """,
                id
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy phiếu nhập kho #" + id);
        Map<String, Object> po = new java.util.LinkedHashMap<>(rows.get(0));
        scopeContext.assertBranchInScope(((Number) po.get("branch_id")).longValue());
        List<Map<String, Object>> items = jdbc.queryForList(
                """
                SELECT poi.*, ii.item_code, ii.name AS item_name, ii.base_unit
                FROM purchase_order_items poi
                JOIN inventory_items ii ON ii.id = poi.inventory_item_id
                WHERE poi.po_id = ?
                ORDER BY poi.id
                """,
                id
        );
        po.put("items", items);
        return ApiResponse.ok(po);
    }

    @PostMapping("/purchase-orders")
    @Transactional
    public ApiResponse<Map<String, Object>> createPurchaseOrder(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("INVENTORY.CREATE");
        UserPrincipal actor = scopeContext.currentUser();
        Long branchId = scopeContext.resolveBranchId(((Number) body.get("branchId")).longValue());
        Long supplierId = ((Number) body.get("supplierId")).longValue();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) body.get("items");
        if (items == null || items.isEmpty()) {
            throw ApiException.badRequest("Phiếu nhập kho phải có ít nhất 1 mặt hàng.");
        }
        String status = String.valueOf(body.getOrDefault("status", "ORDERED")).trim().toUpperCase();
        if (!java.util.Set.of("DRAFT", "ORDERED").contains(status)) {
            status = "ORDERED";
        }
        String poCode = body.get("poCode") != null && !String.valueOf(body.get("poCode")).isBlank()
                ? String.valueOf(body.get("poCode")).trim().toUpperCase()
                : "PO-" + System.currentTimeMillis();

        Long poId = jdbc.queryForObject(
                """
                INSERT INTO purchase_orders (po_code, branch_id, supplier_id, status, total_amount, ordered_at, created_by, note, is_simulated)
                VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP, ?, ?, false) RETURNING id
                """,
                Long.class, poCode, branchId, supplierId, status, actor.getEmployeeId(), body.get("note")
        );

        BigDecimal totalAmount = BigDecimal.ZERO;
        for (Map<String, Object> it : items) {
            Long itemId = ((Number) it.get("inventoryItemId")).longValue();
            Map<String, Object> itemMeta = jdbc.queryForMap("SELECT purchase_unit, base_unit FROM inventory_items WHERE id = ?", itemId);
            String purchaseUnit = it.get("purchaseUnit") != null ? String.valueOf(it.get("purchaseUnit")) : String.valueOf(itemMeta.get("purchase_unit"));
            BigDecimal convFactor = it.get("conversionFactor") != null
                    ? new BigDecimal(String.valueOf(it.get("conversionFactor")))
                    : BigDecimal.ONE;
            if (convFactor.compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest("Hệ số quy đổi phải lớn hơn 0.");
            }
            BigDecimal qtyOrdered = new BigDecimal(String.valueOf(it.get("qtyOrdered")));
            if (qtyOrdered.compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.badRequest("Số lượng đặt hàng phải lớn hơn 0.");
            }
            BigDecimal unitPricePurchase = new BigDecimal(String.valueOf(it.get("unitPricePurchase")));
            if (unitPricePurchase.compareTo(BigDecimal.ZERO) < 0) {
                throw ApiException.badRequest("Đơn giá nhập không được âm.");
            }
            BigDecimal unitCostBase = unitPricePurchase.divide(convFactor, 4, RoundingMode.HALF_UP);
            BigDecimal lineTotal = unitPricePurchase.multiply(qtyOrdered).setScale(2, RoundingMode.HALF_UP);
            totalAmount = totalAmount.add(lineTotal);

            jdbc.update(
                    """
                    INSERT INTO purchase_order_items (
                        po_id, inventory_item_id, purchase_unit, conversion_factor, qty_ordered,
                        qty_received, base_qty_received, unit_price_purchase, unit_cost_base, line_total, batch_code, expired_at
                    ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?::date)
                    """,
                    poId, itemId, purchaseUnit, convFactor, qtyOrdered, unitPricePurchase, unitCostBase, lineTotal,
                    it.get("batchCode"), it.get("expiredAt")
            );
        }
        jdbc.update("UPDATE purchase_orders SET total_amount = ? WHERE id = ?", totalAmount, poId);
        return ApiResponse.created(getPurchaseOrderDetail(poId).data());
    }

    @PostMapping("/purchase-orders/{id}/receive")
    @Transactional
    public ApiResponse<Map<String, Object>> receivePurchaseOrder(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        scopeContext.requirePermission("INVENTORY.CREATE");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> poRows = jdbc.queryForList("SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE", id);
        if (poRows.isEmpty()) throw ApiException.notFound("Không tìm thấy phiếu nhập kho #" + id);
        Map<String, Object> po = poRows.get(0);
        Long branchId = ((Number) po.get("branch_id")).longValue();
        scopeContext.assertBranchInScope(branchId);
        String status = String.valueOf(po.get("status"));
        if ("RECEIVED".equals(status)) {
            throw ApiException.conflict("Phiếu nhập kho #" + id + " đã được nhập kho trước đó.");
        }
        if ("CANCELLED".equals(status)) {
            throw ApiException.badRequest("Không thể nhập kho phiếu đã hủy.");
        }

        List<Map<String, Object>> items = jdbc.queryForList("SELECT * FROM purchase_order_items WHERE po_id = ? ORDER BY id FOR UPDATE", id);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> reqItems = body != null && body.get("items") instanceof List ? (List<Map<String, Object>>) body.get("items") : null;

        boolean allReceived = true;
        for (Map<String, Object> item : items) {
            Long poItemId = ((Number) item.get("id")).longValue();
            Long itemId = ((Number) item.get("inventory_item_id")).longValue();
            BigDecimal qtyOrdered = new BigDecimal(String.valueOf(item.get("qty_ordered")));
            BigDecimal prevReceived = new BigDecimal(String.valueOf(item.get("qty_received")));
            BigDecimal remainingToReceive = qtyOrdered.subtract(prevReceived);
            if (remainingToReceive.compareTo(BigDecimal.ZERO) <= 0) continue;

            BigDecimal receivePurchaseQty = remainingToReceive;
            String reqBatchCode = item.get("batch_code") != null ? String.valueOf(item.get("batch_code")) : null;
            Object reqExpiredAt = item.get("expired_at");
            if (reqItems != null) {
                Map<String, Object> match = reqItems.stream()
                        .filter(x -> x.get("poItemId") != null && ((Number) x.get("poItemId")).longValue() == poItemId)
                        .findFirst().orElse(null);
                if (match == null) {
                    allReceived = false;
                    continue;
                }
                receivePurchaseQty = new BigDecimal(String.valueOf(match.get("qtyReceived")));
                if (match.get("batchCode") != null) reqBatchCode = String.valueOf(match.get("batchCode"));
                if (match.get("expiredAt") != null) reqExpiredAt = String.valueOf(match.get("expiredAt"));
            }
            if (receivePurchaseQty.compareTo(BigDecimal.ZERO) <= 0 || receivePurchaseQty.compareTo(remainingToReceive) > 0) {
                throw ApiException.badRequest("Số lượng thực nhận không hợp lệ cho dòng #" + poItemId + " (còn lại: " + remainingToReceive + ").");
            }

            BigDecimal factor = new BigDecimal(String.valueOf(item.get("conversion_factor")));
            BigDecimal baseQty = receivePurchaseQty.multiply(factor).setScale(3, RoundingMode.HALF_UP);
            BigDecimal unitCostBase = new BigDecimal(String.valueOf(item.get("unit_cost_base")));

            // Ensure branch_inventory row
            List<Map<String, Object>> biRows = jdbc.queryForList(
                    "SELECT on_hand_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                    branchId, itemId
            );
            if (biRows.isEmpty()) {
                jdbc.update(
                        "INSERT INTO branch_inventory (branch_id, inventory_item_id, on_hand_qty, reserved_qty, moving_avg_cost, min_stock_threshold) VALUES (?, ?, 0, 0, 0, 0)",
                        branchId, itemId
                );
                biRows = jdbc.queryForList(
                        "SELECT on_hand_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                        branchId, itemId
                );
            }
            BigDecimal beforeQty = new BigDecimal(String.valueOf(biRows.get(0).get("on_hand_qty")));
            BigDecimal oldAvg = new BigDecimal(String.valueOf(biRows.get(0).get("moving_avg_cost")));
            BigDecimal afterQty = beforeQty.add(baseQty);
            BigDecimal newAvg = afterQty.compareTo(BigDecimal.ZERO) > 0
                    ? beforeQty.multiply(oldAvg).add(baseQty.multiply(unitCostBase)).divide(afterQty, 4, RoundingMode.HALF_UP)
                    : unitCostBase;

            jdbc.update(
                    "UPDATE branch_inventory SET on_hand_qty = ?, moving_avg_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    afterQty, newAvg, branchId, itemId
            );
            String batchCode = (reqBatchCode == null || reqBatchCode.isBlank())
                    ? (po.get("po_code") + "-" + poItemId)
                    : reqBatchCode.trim();
            Long batchId = jdbc.queryForObject(
                    """
                    INSERT INTO inventory_batches (
                        branch_id, inventory_item_id, po_item_id, batch_code, received_at, expired_at,
                        initial_qty, remaining_qty, import_unit_cost, status
                    ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?::date, ?, ?, ?, 'ACTIVE') RETURNING id
                    """,
                    Long.class, branchId, itemId, poItemId, batchCode,
                    reqExpiredAt == null ? null : String.valueOf(reqExpiredAt),
                    baseQty, baseQty, unitCostBase
            );
            jdbc.update(
                    """
                    INSERT INTO inventory_transactions (
                        branch_id, inventory_item_id, batch_id, txn_type, qty_change, unit_cost, cost_source,
                        total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key, note, created_by, is_simulated
                    ) VALUES (?, ?, ?, 'PURCHASE_IN', ?, ?, 'IMPORT_COST', ?, ?, ?, 'PURCHASE_ORDER', ?, ?, ?, ?, false)
                    """,
                    branchId, itemId, batchId, baseQty, unitCostBase,
                    unitCostBase.multiply(baseQty).setScale(2, RoundingMode.HALF_UP),
                    beforeQty, afterQty, id, "PO-RCV-" + id + "-" + poItemId + "-" + System.currentTimeMillis(),
                    "Nhập kho theo " + po.get("po_code"), actor.getEmployeeId()
            );
            BigDecimal nextRecv = prevReceived.add(receivePurchaseQty);
            if (nextRecv.compareTo(qtyOrdered) < 0) allReceived = false;
            jdbc.update(
                    "UPDATE purchase_order_items SET qty_received = ?, base_qty_received = base_qty_received + ? WHERE id = ?",
                    nextRecv, baseQty, poItemId
            );
        }

        if (allReceived) {
            jdbc.update(
                    "UPDATE purchase_orders SET status = 'RECEIVED', received_at = CURRENT_TIMESTAMP, approved_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                    actor.getEmployeeId(), id
            );
        } else {
            jdbc.update("UPDATE purchase_orders SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", id);
        }
        return ApiResponse.ok(getPurchaseOrderDetail(id).data());
    }

    @PostMapping("/branches")
    public ApiResponse<Map<String, Object>> createBranch(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("BRANCHES.EDIT");
        Long marketId = scopeContext.resolveMarketId(((Number) body.get("marketId")).longValue());
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String name = String.valueOf(body.get("name")).trim();
        Long id = jdbc.queryForObject(
                """
                INSERT INTO branches (market_id, code, name, province_code, ward_code, street_address, ward_name_snapshot, province_name_snapshot, phone, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE') RETURNING id
                """,
                Long.class, marketId, code, name,
                body.getOrDefault("provinceCode", "79"),
                body.getOrDefault("wardCode", "26734"),
                body.getOrDefault("streetAddress", ""),
                body.getOrDefault("wardNameSnapshot", "Phường Bến Nghé"),
                body.getOrDefault("provinceNameSnapshot", "TP. Hồ Chí Minh"),
                body.get("phone")
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM branches WHERE id = ?", id));
    }

    @PutMapping("/branches/{id}")
    public ApiResponse<Map<String, Object>> updateBranch(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("BRANCHES.EDIT");
        scopeContext.resolveBranchId(id);
        int updated = jdbc.update(
                "UPDATE branches SET name = COALESCE(?, name), phone = COALESCE(?, phone), street_address = COALESCE(?, street_address) WHERE id = ?",
                body.get("name"), body.get("phone"), body.get("streetAddress"), id
        );
        if (updated == 0) throw ApiException.notFound("Không tìm thấy chi nhánh #" + id);
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM branches WHERE id = ?", id));
    }

    @GetMapping("/employees/{id}")
    public ApiResponse<Map<String, Object>> employeeDetail(@PathVariable Long id) {
        scopeContext.requirePermission("EMPLOYEES.VIEW");
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT e.id, e.employee_code, e.full_name, e.phone, e.email, e.job_title,
                       e.employment_type, e.standard_hourly_cost, e.hire_date, e.terminated_at, e.status,
                       eba.branch_id, b.code AS branch_code, b.name AS branch_name,
                       ua.id AS user_account_id, ua.username, ua.status AS account_status
                FROM employees e
                LEFT JOIN employee_branch_assignments eba ON eba.employee_id = e.id AND eba.is_primary = true
                LEFT JOIN branches b ON b.id = eba.branch_id
                LEFT JOIN user_accounts ua ON ua.employee_id = e.id AND ua.account_type = 'EMPLOYEE'
                WHERE e.id = ?
                """,
                id
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy nhân viên #" + id);
        Map<String, Object> emp = new java.util.LinkedHashMap<>(rows.get(0));
        if (emp.get("branch_id") != null) {
            scopeContext.assertBranchInScope(((Number) emp.get("branch_id")).longValue());
        }
        List<Map<String, Object>> shiftLogs = jdbc.queryForList(
                """
                SELECT esl.*, ws.shift_date, ws.shift_code, b.code AS branch_code
                FROM employee_shift_logs esl
                JOIN work_shifts ws ON ws.id = esl.work_shift_id
                JOIN branches b ON b.id = ws.branch_id
                WHERE esl.employee_id = ?
                ORDER BY ws.shift_date DESC, esl.id DESC
                LIMIT 50
                """,
                id
        );
        emp.put("attendanceLogs", shiftLogs);
        return ApiResponse.ok(emp);
    }

    private Long resolveEmployeeBranchId(Map<String, Object> body) {
        Object rawId = body.get("branchId");
        Object rawCode = body.get("branchCode");
        if (rawId != null && !String.valueOf(rawId).isBlank()) {
            String s = String.valueOf(rawId).trim();
            if ("hq".equalsIgnoreCase(s) || "all".equalsIgnoreCase(s)) return null;
            if (s.matches("^\\d+$")) {
                Long id = Long.parseLong(s);
                Integer cnt = jdbc.queryForObject("SELECT count(*) FROM branches WHERE id = ?", Integer.class, id);
                if (cnt == null || cnt == 0) {
                    throw ApiException.badRequest("Chi nhánh #" + id + " không tồn tại trong hệ thống.");
                }
                return scopeContext.resolveBranchId(id);
            }
            rawCode = s;
        }
        if (rawCode != null && !String.valueOf(rawCode).isBlank()) {
            String code = String.valueOf(rawCode).trim().toUpperCase();
            if ("HQ".equals(code) || "ALL".equals(code)) return null;
            List<Long> ids = jdbc.queryForList("SELECT id FROM branches WHERE upper(code) = ?", Long.class, code);
            if (ids.isEmpty()) {
                throw ApiException.badRequest("Chi nhánh '" + code + "' không tồn tại trong hệ thống.");
            }
            return scopeContext.resolveBranchId(ids.get(0));
        }
        return null;
    }

    @PostMapping("/employees")
    @Transactional
    public ApiResponse<Map<String, Object>> createEmployee(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("EMPLOYEES.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        Long branchId = resolveEmployeeBranchId(body);
        String code = body.get("employeeCode") != null ? String.valueOf(body.get("employeeCode")).trim().toUpperCase() : "";
        String fullName = body.get("fullName") != null ? String.valueOf(body.get("fullName")).trim() : "";
        if (code.isBlank() || fullName.isBlank()) {
            throw ApiException.badRequest("Mã nhân viên và họ tên là bắt buộc.");
        }
        Integer dupCount = jdbc.queryForObject("SELECT count(*) FROM employees WHERE upper(employee_code) = ?", Integer.class, code);
        if (dupCount != null && dupCount > 0) {
            throw ApiException.conflict("Mã nhân viên '" + code + "' đã tồn tại.");
        }
        String jobTitle = String.valueOf(body.getOrDefault("jobTitle", body.getOrDefault("position", "BARISTA"))).trim();
        String empType = String.valueOf(body.getOrDefault("employmentType", "FULL_TIME")).trim().toUpperCase();
        if (!java.util.Set.of("FULL_TIME", "PART_TIME").contains(empType)) {
            empType = "FULL_TIME";
        }
        String hireDate = body.get("hireDate") != null && !String.valueOf(body.get("hireDate")).isBlank()
                ? String.valueOf(body.get("hireDate")).trim()
                : java.time.LocalDate.now().toString();
        Long id = jdbc.queryForObject(
                """
                INSERT INTO employees (employee_code, full_name, phone, email, job_title, employment_type, hire_date, status, is_simulated)
                VALUES (?, ?, ?, ?, ?, ?, ?::date, 'ACTIVE', false) RETURNING id
                """,
                Long.class, code, fullName, body.get("phone"), body.get("email"), jobTitle, empType, hireDate
        );
        if (branchId != null) {
            jdbc.update(
                    """
                    INSERT INTO employee_branch_assignments (employee_id, branch_id, assigned_job_title, effective_from, is_primary, reason)
                    VALUES (?, ?, ?, ?::date, true, 'Phân công ban đầu')
                    """,
                    id, branchId, jobTitle, hireDate
            );
        }
        String afterJson = String.format(
                "{\"employeeCode\":\"%s\",\"jobTitle\":\"%s\",\"employmentType\":\"%s\",\"status\":\"ACTIVE\",\"branchId\":%s}",
                code.replace("\"", ""), jobTitle.replace("\"", ""), empType, branchId != null ? branchId : "null"
        );
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, branch_id, action, entity_type, entity_id, entity_name_snapshot, result_status, after_data, reason)
                VALUES (?, ?, ?, 'EMPLOYEE_CREATE', 'EMPLOYEES', ?, ?, 'SUCCESS', ?::jsonb, ?)
                """,
                actor.getAccountId(), actor.getRoleCode(), branchId, String.valueOf(id), code, afterJson, "Tạo nhân viên " + fullName
        );
        return ApiResponse.created(employeeDetail(id).data());
    }

    @PutMapping("/employees/{id}")
    @Transactional
    public ApiResponse<Map<String, Object>> updateEmployee(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("EMPLOYEES.EDIT");
        UserPrincipal actor = scopeContext.currentUser();
        List<Map<String, Object>> rows = jdbc.queryForList(
                """
                SELECT e.id, eba.branch_id
                FROM employees e
                LEFT JOIN employee_branch_assignments eba ON eba.employee_id = e.id AND eba.is_primary = true
                WHERE e.id = ?
                """,
                id
        );
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy nhân viên #" + id);
        if (rows.get(0).get("branch_id") != null) {
            scopeContext.assertBranchInScope(((Number) rows.get(0).get("branch_id")).longValue());
        }
        String jobTitle = body.get("jobTitle") != null ? String.valueOf(body.get("jobTitle")) : (body.get("position") != null ? String.valueOf(body.get("position")) : null);
        String empType = body.get("employmentType") != null ? String.valueOf(body.get("employmentType")).trim().toUpperCase() : null;
        String status = body.get("status") != null ? String.valueOf(body.get("status")).trim().toUpperCase() : null;
        jdbc.update(
                """
                UPDATE employees
                SET full_name = COALESCE(?, full_name),
                    phone = COALESCE(?, phone),
                    email = COALESCE(?, email),
                    job_title = COALESCE(?, job_title),
                    employment_type = COALESCE(?, employment_type),
                    status = COALESCE(?, status),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                body.get("fullName"), body.get("phone"), body.get("email"), jobTitle, empType, status, id
        );
        if (body.containsKey("branchId") || body.containsKey("branchCode")) {
            Long newBranchId = resolveEmployeeBranchId(body);
            if (newBranchId != null) {
                jdbc.update("UPDATE employee_branch_assignments SET is_primary = false, effective_to = CURRENT_DATE WHERE employee_id = ? AND is_primary = true AND branch_id <> ?", id, newBranchId);
                Integer exists = jdbc.queryForObject("SELECT count(*) FROM employee_branch_assignments WHERE employee_id = ? AND branch_id = ? AND is_primary = true", Integer.class, id, newBranchId);
                if (exists == null || exists == 0) {
                    jdbc.update(
                            "INSERT INTO employee_branch_assignments (employee_id, branch_id, assigned_job_title, effective_from, is_primary, reason) VALUES (?, ?, COALESCE(?, 'BARISTA'), CURRENT_DATE, true, 'Cập nhật chi nhánh')",
                            id, newBranchId, jobTitle
                    );
                }
            }
        }
        jdbc.update(
                """
                INSERT INTO audit_logs (actor_account_id, actor_role_snapshot, action, entity_type, entity_id, result_status, reason)
                VALUES (?, ?, 'EMPLOYEE_UPDATE', 'EMPLOYEES', ?, 'SUCCESS', 'Cập nhật hồ sơ nhân viên')
                """,
                actor.getAccountId(), actor.getRoleCode(), String.valueOf(id)
        );
        return ApiResponse.ok(employeeDetail(id).data());
    }
}
