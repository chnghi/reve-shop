package com.reve.shop.common;

/**
 * Shared SQL metric expressions for management-accounting consistency across
 * AdminFinanceController and AdminBiController.
 */
public final class FinancialMetricHelper {

    private FinancialMetricHelper() {}

    /** Primary paid-sales recognition filter: COMPLETED and financially settled (including subsequent partial/full refunds). */
    public static final String RECOGNIZED_SALES_FILTER =
            "o.order_status = 'COMPLETED' AND o.payment_status IN ('PAID', 'PARTIALLY_REFUNDED', 'REFUNDED')";

    /** Gross active order value excluding CANCELLED orders. */
    public static final String GROSS_ACTIVE_REVENUE_EXPR =
            "COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status <> 'CANCELLED'), 0)";

    /** Net sales including VAT after refunds and returns for recognized paid sales. */
    public static final String NET_REVENUE_EXPR =
            "COALESCE(SUM(GREATEST(0, o.total_amount - o.refunded_amount - o.returned_amount)) FILTER (WHERE "
                    + RECOGNIZED_SALES_FILTER + "), 0)";

    /** Proportionally adjusted pre-tax revenue after refunds and returns, guarded against zero/negative amounts. */
    public static final String ADJUSTED_PRE_TAX_EXPR =
            "COALESCE(SUM(CASE WHEN o.total_amount > 0 "
                    + "THEN ROUND(o.pre_tax_amount * GREATEST(0, o.total_amount - o.refunded_amount - o.returned_amount) / o.total_amount, 2) "
                    + "ELSE 0 END) FILTER (WHERE " + RECOGNIZED_SALES_FILTER + "), 0)";

    /** Proportionally adjusted VAT after refunds and returns, guarded against zero/negative amounts. */
    public static final String ADJUSTED_VAT_EXPR =
            "COALESCE(SUM(CASE WHEN o.total_amount > 0 "
                    + "THEN ROUND(o.tax_amount * GREATEST(0, o.total_amount - o.refunded_amount - o.returned_amount) / o.total_amount, 2) "
                    + "ELSE 0 END) FILTER (WHERE " + RECOGNIZED_SALES_FILTER + "), 0)";

    /** Authoritative COGS for completed orders (retains incurred F&B BOM cost even when subsequently refunded). */
    public static final String COMPLETED_COGS_EXPR =
            "COALESCE(SUM(o.total_cogs_amount) FILTER (WHERE o.order_status = 'COMPLETED'), 0)";

    /** Incurred COGS for orders cancelled after inventory deduction (waste/cancellation cost). */
    public static final String CANCELLATION_WASTE_COGS_EXPR =
            "COALESCE(SUM(o.total_cogs_amount) FILTER (WHERE o.order_status = 'CANCELLED' AND o.inventory_status = 'DEDUCTED'), 0)";

    /** Cash collected net of refunds across non-cancelled orders. */
    public static final String CASH_COLLECTED_EXPR =
            "COALESCE(SUM(GREATEST(0, o.paid_amount - o.refunded_amount)) FILTER (WHERE o.order_status <> 'CANCELLED'), 0)";

    /** Completed orders still unpaid (tracked separately from recognized paid sales). */
    public static final String UNPAID_COMPLETED_EXPR =
            "COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status = 'COMPLETED' AND o.payment_status = 'UNPAID'), 0)";

    /** Pending/confirmed unpaid pipeline excluded from recognized sales. */
    public static final String PENDING_UNPAID_EXPR =
            "COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status IN ('PENDING_CONFIRM', 'CONFIRMED') AND o.payment_status = 'UNPAID'), 0)";
}
