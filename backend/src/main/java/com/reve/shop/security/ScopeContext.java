package com.reve.shop.security;

import com.reve.shop.common.ApiException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class ScopeContext {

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
     * Resolves effective branch filter. Rejects with 403 if a BRANCH user requests another branch.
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

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank() || "ALL".equalsIgnoreCase(value) || "GLOBAL".equalsIgnoreCase(value)) {
            return null;
        }
        return value.trim();
    }
}
