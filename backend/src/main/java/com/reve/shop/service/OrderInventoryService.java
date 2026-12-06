package com.reve.shop.service;

import com.reve.shop.common.ApiException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@Service
public class OrderInventoryService {

    private final JdbcTemplate jdbc;

    public OrderInventoryService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public BigDecimal computeEstimatedSkuCost(Long branchId, Long productSkuId) {
        if (productSkuId == null) return BigDecimal.ZERO;
        BigDecimal cost = jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(ri.qty_per_portion * ri.waste_factor * COALESCE(bi.moving_avg_cost, 0)), 0)
                FROM recipes r
                JOIN recipe_items ri ON ri.recipe_id = r.id
                LEFT JOIN branch_inventory bi ON bi.branch_id = ? AND bi.inventory_item_id = ri.inventory_item_id
                WHERE r.target_type = 'SKU' AND r.product_sku_id = ? AND r.is_active = true
                """,
                BigDecimal.class,
                branchId, productSkuId
        );
        return cost == null ? BigDecimal.ZERO : cost.setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal computeEstimatedToppingCost(Long branchId, String toppingId) {
        if (toppingId == null || toppingId.isBlank()) return BigDecimal.ZERO;
        BigDecimal cost = jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(ri.qty_per_portion * ri.waste_factor * COALESCE(bi.moving_avg_cost, 0)), 0)
                FROM recipes r
                JOIN recipe_items ri ON ri.recipe_id = r.id
                LEFT JOIN branch_inventory bi ON bi.branch_id = ? AND bi.inventory_item_id = ri.inventory_item_id
                WHERE r.target_type = 'TOPPING' AND r.topping_id = ? AND r.is_active = true
                """,
                BigDecimal.class,
                branchId, toppingId
        );
        return cost == null ? BigDecimal.ZERO : cost.setScale(2, RoundingMode.HALF_UP);
    }

    public void reserveForSku(Long branchId, Long orderId, Long orderItemId, Long productSkuId, int qty) {
        if (productSkuId == null || qty <= 0) return;
        List<Map<String, Object>> bom = jdbc.queryForList(
                """
                SELECT ri.inventory_item_id, (ri.qty_per_portion * ri.waste_factor * ?) AS needed_qty, ii.name AS item_name
                FROM recipes r
                JOIN recipe_items ri ON ri.recipe_id = r.id
                JOIN inventory_items ii ON ii.id = ri.inventory_item_id
                WHERE r.target_type = 'SKU' AND r.product_sku_id = ? AND r.is_active = true
                """,
                qty, productSkuId
        );
        reserveIngredients(branchId, orderId, orderItemId, bom);
    }

    public void reserveForTopping(Long branchId, Long orderId, Long orderItemId, String toppingId, int qty) {
        if (toppingId == null || toppingId.isBlank() || qty <= 0) return;
        List<Map<String, Object>> bom = jdbc.queryForList(
                """
                SELECT ri.inventory_item_id, (ri.qty_per_portion * ri.waste_factor * ?) AS needed_qty, ii.name AS item_name
                FROM recipes r
                JOIN recipe_items ri ON ri.recipe_id = r.id
                JOIN inventory_items ii ON ii.id = ri.inventory_item_id
                WHERE r.target_type = 'TOPPING' AND r.topping_id = ? AND r.is_active = true
                """,
                qty, toppingId
        );
        reserveIngredients(branchId, orderId, orderItemId, bom);
    }

    private void reserveIngredients(Long branchId, Long orderId, Long orderItemId, List<Map<String, Object>> bom) {
        for (Map<String, Object> row : bom) {
            Long itemId = ((Number) row.get("inventory_item_id")).longValue();
            BigDecimal needed = new BigDecimal(String.valueOf(row.get("needed_qty"))).setScale(3, RoundingMode.HALF_UP);
            if (needed.compareTo(BigDecimal.ZERO) <= 0) continue;

            List<Map<String, Object>> invRows = jdbc.queryForList(
                    "SELECT on_hand_qty, reserved_qty FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                    branchId, itemId
            );
            if (invRows.isEmpty()) {
                throw ApiException.badRequest("Chi nhánh chưa có tồn kho cho nguyên liệu: " + row.get("item_name"));
            }
            BigDecimal onHand = new BigDecimal(String.valueOf(invRows.get(0).get("on_hand_qty")));
            BigDecimal reserved = new BigDecimal(String.valueOf(invRows.get(0).get("reserved_qty")));
            BigDecimal available = onHand.subtract(reserved);
            if (available.compareTo(needed) < 0) {
                throw ApiException.badRequest("Không đủ tồn kho khả dụng cho nguyên liệu: " + row.get("item_name"));
            }

            jdbc.update(
                    "UPDATE branch_inventory SET reserved_qty = reserved_qty + ?, updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    needed, branchId, itemId
            );
            jdbc.update(
                    """
                    INSERT INTO inventory_reservations (branch_id, order_id, order_item_id, inventory_item_id, reserved_qty, status)
                    VALUES (?, ?, ?, ?, ?, 'ACTIVE')
                    """,
                    branchId, orderId, orderItemId, itemId, needed
            );
        }
    }

    public void consumeReservationsForOrder(Long orderId, Long actorEmployeeId, String orderCode) {
        List<Map<String, Object>> active = jdbc.queryForList(
                "SELECT id, branch_id, inventory_item_id, reserved_qty FROM inventory_reservations WHERE order_id = ? AND status = 'ACTIVE' FOR UPDATE",
                orderId
        );
        if (active.isEmpty()) {
            return;
        }
        for (Map<String, Object> res : active) {
            Long resId = ((Number) res.get("id")).longValue();
            Long branchId = ((Number) res.get("branch_id")).longValue();
            Long itemId = ((Number) res.get("inventory_item_id")).longValue();
            BigDecimal qty = new BigDecimal(String.valueOf(res.get("reserved_qty")));

            List<Map<String, Object>> invRows = jdbc.queryForList(
                    "SELECT on_hand_qty, reserved_qty, moving_avg_cost FROM branch_inventory WHERE branch_id = ? AND inventory_item_id = ? FOR UPDATE",
                    branchId, itemId
            );
            if (!invRows.isEmpty()) {
                BigDecimal beforeOnHand = new BigDecimal(String.valueOf(invRows.get(0).get("on_hand_qty")));
                BigDecimal unitCost = new BigDecimal(String.valueOf(invRows.get(0).get("moving_avg_cost")));
                BigDecimal deductQty = qty.min(beforeOnHand);
                BigDecimal afterOnHand = beforeOnHand.subtract(deductQty);

                jdbc.update(
                        """
                        UPDATE branch_inventory
                        SET on_hand_qty = GREATEST(0, on_hand_qty - ?),
                            reserved_qty = GREATEST(0, reserved_qty - ?),
                            updated_at = CURRENT_TIMESTAMP
                        WHERE branch_id = ? AND inventory_item_id = ?
                        """,
                        deductQty, qty, branchId, itemId
                );
                if (deductQty.compareTo(BigDecimal.ZERO) > 0) {
                    deductFefoBatches(branchId, itemId, deductQty);
                    BigDecimal totalCost = unitCost.multiply(deductQty).setScale(2, RoundingMode.HALF_UP);
                    jdbc.update(
                            """
                            INSERT INTO inventory_transactions (
                                branch_id, inventory_item_id, txn_type, qty_change, unit_cost, cost_source,
                                total_cost, before_on_hand, after_on_hand, ref_type, ref_id, idempotency_key,
                                note, created_by, is_simulated
                            ) VALUES (?, ?, 'SALE_EXPORT', ?, ?, 'ACTUAL_MOVING_AVG', ?, ?, ?, 'ORDER', ?, ?, ?, ?, false)
                            """,
                            branchId, itemId, deductQty.negate(), unitCost, totalCost,
                            beforeOnHand, afterOnHand, orderId, "ORDER-DEDUCT-" + resId,
                            "Xuất kho pha chế cho đơn " + orderCode, actorEmployeeId
                    );
                }
            }
            jdbc.update("UPDATE inventory_reservations SET status = 'CONSUMED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?", resId);
        }
        jdbc.update("UPDATE orders SET inventory_status = 'DEDUCTED', updated_at = CURRENT_TIMESTAMP WHERE id = ?", orderId);
    }

    public void releaseReservationsForOrder(Long orderId) {
        List<Map<String, Object>> active = jdbc.queryForList(
                "SELECT id, branch_id, inventory_item_id, reserved_qty FROM inventory_reservations WHERE order_id = ? AND status = 'ACTIVE' FOR UPDATE",
                orderId
        );
        if (active.isEmpty()) {
            return;
        }
        for (Map<String, Object> res : active) {
            Long resId = ((Number) res.get("id")).longValue();
            Long branchId = ((Number) res.get("branch_id")).longValue();
            Long itemId = ((Number) res.get("inventory_item_id")).longValue();
            BigDecimal qty = new BigDecimal(String.valueOf(res.get("reserved_qty")));
            jdbc.update(
                    "UPDATE branch_inventory SET reserved_qty = GREATEST(0, reserved_qty - ?), updated_at = CURRENT_TIMESTAMP WHERE branch_id = ? AND inventory_item_id = ?",
                    qty, branchId, itemId
            );
            jdbc.update("UPDATE inventory_reservations SET status = 'RELEASED', resolved_at = CURRENT_TIMESTAMP WHERE id = ?", resId);
        }
        jdbc.update("UPDATE orders SET inventory_status = 'RELEASED', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND inventory_status = 'RESERVED'", orderId);
    }

    private void deductFefoBatches(Long branchId, Long itemId, BigDecimal qtyToDeduct) {
        BigDecimal remaining = qtyToDeduct;
        List<Map<String, Object>> batches = jdbc.queryForList(
                """
                SELECT id, remaining_qty
                FROM inventory_batches
                WHERE branch_id = ? AND inventory_item_id = ? AND remaining_qty > 0
                  AND (expired_at IS NULL OR expired_at >= CURRENT_DATE)
                ORDER BY expired_at ASC NULLS LAST, received_at ASC, id ASC
                FOR UPDATE
                """,
                branchId, itemId
        );
        for (Map<String, Object> b : batches) {
            if (remaining.compareTo(BigDecimal.ZERO) <= 0) break;
            Long batchId = ((Number) b.get("id")).longValue();
            BigDecimal batchQty = new BigDecimal(String.valueOf(b.get("remaining_qty")));
            BigDecimal take = remaining.min(batchQty);
            jdbc.update("UPDATE inventory_batches SET remaining_qty = remaining_qty - ? WHERE id = ?", take, batchId);
            remaining = remaining.subtract(take);
        }
    }

    public int awardLoyaltyPointsForCompletedOrder(Long orderId, Long customerId, BigDecimal totalAmount, String orderCode) {
        if (customerId == null || totalAmount == null || totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        Integer already = jdbc.queryForObject(
                "SELECT count(*) FROM point_transactions WHERE order_id = ? AND txn_type = 'EARN_ORDER'",
                Integer.class, orderId
        );
        if (already != null && already > 0) {
            return 0;
        }
        int earned = totalAmount.divide(BigDecimal.valueOf(10000), 0, RoundingMode.FLOOR).intValue();
        if (earned <= 0) return 0;

        Integer currentPoints = jdbc.queryForObject(
                "SELECT current_points FROM customers WHERE id = ? FOR UPDATE",
                Integer.class, customerId
        );
        int balanceAfter = (currentPoints == null ? 0 : currentPoints) + earned;
        jdbc.update("UPDATE customers SET current_points = ? WHERE id = ?", balanceAfter, customerId);
        jdbc.update(
                """
                INSERT INTO point_transactions (customer_id, txn_type, points_delta, balance_after, order_id, note, is_simulated)
                VALUES (?, 'EARN_ORDER', ?, ?, ?, ?, false)
                """,
                customerId, earned, balanceAfter, orderId, "Tích điểm đơn hoàn tất " + orderCode
        );
        return earned;
    }
}
