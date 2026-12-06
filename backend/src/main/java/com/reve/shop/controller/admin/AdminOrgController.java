package com.reve.shop.controller.admin;

import com.reve.shop.common.ApiException;
import com.reve.shop.common.ApiResponse;
import com.reve.shop.common.PageResponse;
import com.reve.shop.security.ScopeContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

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

    @PostMapping("/suppliers")
    public ApiResponse<Map<String, Object>> createSupplier(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("SUPPLIERS.EDIT");
        String code = String.valueOf(body.get("code")).trim().toUpperCase();
        String name = String.valueOf(body.get("name")).trim();
        Long id = jdbc.queryForObject(
                "INSERT INTO suppliers (code, name, phone, email, address, status) VALUES (?, ?, ?, ?, ?, 'ACTIVE') RETURNING id",
                Long.class, code, name, body.get("phone"), body.get("email"), body.get("address")
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM suppliers WHERE id = ?", id));
    }

    @GetMapping("/purchase-orders")
    public ApiResponse<List<Map<String, Object>>> listPurchaseOrders(@RequestParam(required = false) String branchCode) {
        scopeContext.requirePermission("SUPPLIERS.VIEW");
        String effectiveBranch = scopeContext.resolveBranchCode(branchCode);
        String effectiveMarket = scopeContext.resolveMarketCode(null);
        StringBuilder sql = new StringBuilder(
                """
                SELECT po.*, s.name AS supplier_name, b.code AS branch_code, m.code AS market_code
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

    @PostMapping("/employees")
    public ApiResponse<Map<String, Object>> createEmployee(@RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("EMPLOYEES.EDIT");
        Long branchId = scopeContext.resolveBranchId(((Number) body.get("branchId")).longValue());
        String code = String.valueOf(body.get("employeeCode")).trim().toUpperCase();
        String fullName = String.valueOf(body.get("fullName")).trim();
        String position = String.valueOf(body.getOrDefault("position", "BARISTA"));
        Long id = jdbc.queryForObject(
                """
                INSERT INTO employees (employee_code, branch_id, full_name, phone, email, position_title, status)
                VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE') RETURNING id
                """,
                Long.class, code, branchId, fullName, body.get("phone"), body.get("email"), position
        );
        return ApiResponse.created(jdbc.queryForMap("SELECT * FROM employees WHERE id = ?", id));
    }

    @PutMapping("/employees/{id}")
    public ApiResponse<Map<String, Object>> updateEmployee(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        scopeContext.requirePermission("EMPLOYEES.EDIT");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, branch_id FROM employees WHERE id = ?", id);
        if (rows.isEmpty()) throw ApiException.notFound("Không tìm thấy nhân viên #" + id);
        if (rows.get(0).get("branch_id") != null) {
            scopeContext.assertBranchInScope(((Number) rows.get(0).get("branch_id")).longValue());
        }
        jdbc.update(
                "UPDATE employees SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone), position_title = COALESCE(?, position_title) WHERE id = ?",
                body.get("fullName"), body.get("phone"), body.get("position"), id
        );
        return ApiResponse.ok(jdbc.queryForMap("SELECT * FROM employees WHERE id = ?", id));
    }
}
