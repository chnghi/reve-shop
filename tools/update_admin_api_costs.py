# -*- coding: utf-8 -*-
"""
Update admin-api.js to support both property naming conventions:
- product: name / product_name, margin_grade / calculated from gross_margin_pct
- productivity: seat_capacity / seating_capacity, monthly_hours / total_hours_worked, rent_to_rev_pct / rent_ratio_pct, labor_to_rev_pct / labor_ratio_pct
- period_variations: diff / delta, diff_pct / pct
"""

import os

API_PATH = os.path.join('frontend', 'admin', 'admin-api.js')

with open(API_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# Let's replace getProductMargins implementation
old_get_pm = """        getProductMargins: async function (filters = {}) {
            await simulateNetworkDelay(80);
            const master = await this.ensureCostsLoaded();
            let items = [...(master.product_margins || [])];

            if (filters.category && filters.category !== 'ALL') {
                items = items.filter(p => p.category === filters.category);
            }

            if (filters.marginGrade && filters.marginGrade !== 'ALL') {
                items = items.filter(p => p.margin_grade === filters.marginGrade);
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.trim().toLowerCase();
                items = items.filter(p =>
                    (p.sku && p.sku.toLowerCase().includes(q)) ||
                    (p.product_name && p.product_name.toLowerCase().includes(q)) ||
                    (p.category && p.category.toLowerCase().includes(q))
                );
            }

            const total = items.length;
            const totalRevenue = items.reduce((sum, p) => sum + (p.net_revenue || 0), 0);
            const totalCogs = items.reduce((sum, p) => sum + (p.total_cogs || 0), 0);
            const totalGrossProfit = items.reduce((sum, p) => sum + (p.gross_profit || 0), 0);
            const overallGrossMargin = totalRevenue > 0 ? Number(((totalGrossProfit / totalRevenue) * 100).toFixed(1)) : 0;

            return {
                data: items,
                total,
                totalRevenue,
                totalCogs,
                totalGrossProfit,
                overallGrossMargin
            };
        },"""

new_get_pm = """        getProductMargins: async function (filters = {}) {
            await simulateNetworkDelay(80);
            const master = await this.ensureCostsLoaded();
            let rawItems = master.product_margins || [];

            // Chuẩn hóa thuộc tính sản phẩm
            let items = rawItems.map(p => {
                const pName = p.product_name || p.name || 'Sản phẩm';
                const pMargin = p.gross_margin_pct != null ? p.gross_margin_pct : (p.net_revenue > 0 ? Number((((p.gross_profit || 0) / p.net_revenue) * 100).toFixed(1)) : 0);
                let pGrade = p.margin_grade;
                if (!pGrade) {
                    if (pMargin >= 70) pGrade = 'HIGH';
                    else if (pMargin >= 62) pGrade = 'STANDARD';
                    else pGrade = 'CONTROL';
                }
                return {
                    ...p,
                    name: pName,
                    product_name: pName,
                    gross_margin_pct: pMargin,
                    margin_grade: pGrade
                };
            });

            if (filters.category && filters.category !== 'ALL') {
                items = items.filter(p => p.category === filters.category);
            }

            if (filters.marginGrade && filters.marginGrade !== 'ALL') {
                items = items.filter(p => p.margin_grade === filters.marginGrade);
            }

            if (filters.search && filters.search.trim()) {
                const q = filters.search.trim().toLowerCase();
                items = items.filter(p =>
                    (p.sku && p.sku.toLowerCase().includes(q)) ||
                    (p.product_name && p.product_name.toLowerCase().includes(q)) ||
                    (p.category && p.category.toLowerCase().includes(q))
                );
            }

            const total = items.length;
            const totalRevenue = items.reduce((sum, p) => sum + (p.net_revenue || 0), 0);
            const totalCogs = items.reduce((sum, p) => sum + (p.total_cogs || 0), 0);
            const totalGrossProfit = items.reduce((sum, p) => sum + (p.gross_profit || 0), 0);
            const overallGrossMargin = totalRevenue > 0 ? Number(((totalGrossProfit / totalRevenue) * 100).toFixed(1)) : 0;

            return {
                data: items,
                total,
                totalRevenue,
                totalCogs,
                totalGrossProfit,
                overallGrossMargin
            };
        },"""

if old_get_pm in content:
    content = content.replace(old_get_pm, new_get_pm)
    print("Updated getProductMargins with normalized product properties!")
else:
    print("Could not find exact old_get_pm pattern!")

with open(API_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print("Saved frontend/admin/admin-api.js successfully!")
