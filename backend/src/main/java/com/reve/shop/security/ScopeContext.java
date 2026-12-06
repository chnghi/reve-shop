package com.reve.shop.security;

import com.reve.shop.common.ApiException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class ScopeContext {

    private final JdbcTemplate jdbc;

    public ScopeContext(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UserPrincipal currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw ApiException.unauthorized("Chưa đăng nhập.");
        }
        return principal;
    }

    public void requirePermission(String permissionCode) {
        UserPrincipal user = currentUser();
        if (!user.hasPermission(permissionCode)) {
            throw ApiException.forbidden("Thiếu quyền yêu cầu: " + permissionCode);
        }
    }

    /**
     * Resolves effective market filter. Rejects with 403 if a MARKET/BRANCH user requests another market.
     */
    public String resolveMarketCode(String requestedMarket) {
        UserPrincipal user = currentUser();
        String req = normalizeFilter(requestedMarket);
        if (user.isGlobalScope()) {
            return req;
        }
        String assignedMarket = user.getMarketCode();
        if (req != null && assignedMarket != null && !req.equalsIgnoreCase(assignedMarket)) {
            throw ApiException.forbidden("Không được phép truy cập thị trường ngoài phạm vi: " + req);
        }
        return assignedMarket;
    }

    /**
     * Resolves effective branch filter.
     * - BRANCH user: rejects any branch other than their assigned branch.
     * - MARKET user: verifies requested branch actually belongs to their granted market.
     */
    public String resolveBranchCode(String requestedBranch) {
        UserPrincipal user = currentUser();
        String req = normalizeFilter(requestedBranch);
        if (user.isGlobalScope()) {
            return req;
        }
        if (user.isBranchScope()) {
            String assignedBranch = user.getBranchCode();
            if (req != null && assignedBranch != null && !req.equalsIgnoreCase(assignedBranch)) {
                throw ApiException.forbidden("Không được phép truy cập chi nhánh ngoài phạm vi: " + req);
            }
            return assignedBranch;
        }
        if (user.isMarketScope() && req != null) {
            assertBranchCodeInMarket(req, user.getMarketCode());
        }
        return req;
    }

    public Long resolveBranchId(Long requestedBranchId) {
        UserPrincipal user = currentUser();
        if (user.isGlobalScope()) {
            return requestedBranchId;
        }
        if (user.isBranchScope()) {
            if (requestedBranchId != null && !requestedBranchId.equals(user.getBranchId())) {
                throw ApiException.forbidden("Không được phép thao tác trên chi nhánh khác.");
            }
            return user.getBranchId();
        }
        if (user.isMarketScope() && requestedBranchId != null) {
            assertBranchIdInMarket(requestedBranchId, user.getMarketId());
        }
        return requestedBranchId;
    }

    public Long resolveMarketId(Long requestedMarketId) {
        UserPrincipal user = currentUser();
        if (user.isGlobalScope()) {
            return requestedMarketId;
        }
        if (requestedMarketId != null && !requestedMarketId.equals(user.getMarketId())) {
            throw ApiException.forbidden("Không được phép thao tác trên thị trường khác.");
        }
        return user.getMarketId();
    }

    public void assertBranchInScope(Long branchId) {
        if (branchId == null) return;
        UserPrincipal user = currentUser();
        if (user.isGlobalScope()) return;
        if (user.isBranchScope()) {
            if (!branchId.equals(user.getBranchId())) {
                throw ApiException.forbidden("Không được phép thao tác trên chi nhánh ngoài phạm vi #" + branchId);
            }
            return;
        }
        if (user.isMarketScope()) {
            assertBranchIdInMarket(branchId, user.getMarketId());
        }
    }

    private void assertBranchCodeInMarket(String branchCode, String marketCode) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT m.code AS market_code FROM branches b JOIN markets m ON m.id = b.market_id WHERE UPPER(b.code) = UPPER(?)",
                branchCode
        );
        if (rows.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy chi nhánh: " + branchCode);
        }
        String branchMarket = String.valueOf(rows.get(0).get("market_code"));
        if (marketCode == null || !branchMarket.equalsIgnoreCase(marketCode)) {
            throw ApiException.forbidden("Chi nhánh " + branchCode + " không thuộc thị trường được cấp quyền.");
        }
    }

    private void assertBranchIdInMarket(Long branchId, Long marketId) {
        List<Long> mIds = jdbc.queryForList("SELECT market_id FROM branches WHERE id = ?", Long.class, branchId);
        if (mIds.isEmpty()) {
            throw ApiException.notFound("Không tìm thấy chi nhánh #" + branchId);
        }
        if (marketId == null || !mIds.get(0).equals(marketId)) {
            throw ApiException.forbidden("Chi nhánh #" + branchId + " không thuộc thị trường được cấp quyền.");
        }
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank() || "ALL".equalsIgnoreCase(value) || "GLOBAL".equalsIgnoreCase(value)) {
            return null;
        }
        return value.trim();
    }
}
