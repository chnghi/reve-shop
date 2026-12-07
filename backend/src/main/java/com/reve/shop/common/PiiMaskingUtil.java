package com.reve.shop.common;

import com.reve.shop.security.UserPrincipal;

import java.util.Map;

public final class PiiMaskingUtil {

    private PiiMaskingUtil() {}

    public static boolean canViewFullContact(UserPrincipal actor) {
        if (actor == null) return false;
        return "SUPER_ADMIN".equals(actor.getRoleCode()) || actor.hasPermission("CUSTOMER_CONTACT_READ");
    }

    public static String maskPhone(Object raw) {
        if (raw == null) return null;
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) return s;
        if (s.length() <= 6) {
            return "*".repeat(s.length());
        }
        return s.substring(0, 3) + "****" + s.substring(s.length() - 3);
    }

    public static String maskEmail(Object raw) {
        if (raw == null) return null;
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) return s;
        int at = s.indexOf('@');
        if (at <= 0 || at == s.length() - 1) {
            return "***";
        }
        return s.charAt(0) + "***" + s.substring(at);
    }

    public static String maskAddress(Object raw) {
        if (raw == null) return null;
        String s = String.valueOf(raw).trim();
        return s.isEmpty() ? s : "***";
    }

    public static void maskCustomerMap(Map<String, Object> map, UserPrincipal actor) {
        if (map == null || canViewFullContact(actor)) return;
        if (map.containsKey("phone")) map.put("phone", maskPhone(map.get("phone")));
        if (map.containsKey("email")) map.put("email", maskEmail(map.get("email")));
        if (map.containsKey("recipient_phone")) map.put("recipient_phone", maskPhone(map.get("recipient_phone")));
        if (map.containsKey("street_address")) map.put("street_address", maskAddress(map.get("street_address")));
        if (map.containsKey("customer_phone_snapshot")) map.put("customer_phone_snapshot", maskPhone(map.get("customer_phone_snapshot")));
        if (map.containsKey("customer_email_snapshot")) map.put("customer_email_snapshot", maskEmail(map.get("customer_email_snapshot")));
        if (map.containsKey("shipping_street_address")) map.put("shipping_street_address", maskAddress(map.get("shipping_street_address")));
    }
}
