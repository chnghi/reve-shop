# -*- coding: utf-8 -*-
import os

ADMIN_JS_PATH = os.path.join('frontend', 'admin', 'admin.js')

with open(ADMIN_JS_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# Enhance renderCostsVariance
old_var = """            const formatDelta = (delta, pct, isGoodWhenPositive = true) => {
                const isPos = delta >= 0;
                const isGood = isGoodWhenPositive ? isPos : !isPos;
                const icon = isPos ? 'fa-arrow-up' : 'fa-arrow-down';
                const color = isGood ? '#2E7D32' : '#C62828';
                const sign = isPos ? '+' : '';
                return `<span style="color: ${color}; font-weight: 600;"><i class="fa-solid ${icon}" style="font-size: 10px; margin-right: 3px;"></i>${sign}${pct}% (${formatCurrency(delta)})</span>`;
            };

            box.innerHTML = `
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Doanh thu thuần:</span>
                    ${formatDelta(variations.net_revenue.delta, variations.net_revenue.pct, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Giá vốn COGS:</span>
                    ${formatDelta(variations.cogs.delta, variations.cogs.pct, false)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Lợi nhuận gộp:</span>
                    ${formatDelta(variations.gross_profit.delta, variations.gross_profit.pct, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Chi phí vận hành OPEX:</span>
                    ${formatDelta(variations.opex.delta, variations.opex.pct, false)}
                </div>
                <div style="display: flex; justify-content: space-between; padding-top: 2px;">
                    <span style="color: #2E7D32; font-weight: 700;">Lợi nhuận sau CPVH:</span>
                    ${formatDelta(variations.profit_after_opex.delta, variations.profit_after_opex.pct, true)}
                </div>
            `;"""

new_var = """            const formatDelta = (v, isGoodWhenPositive = true) => {
                if (!v) return '—';
                const delta = v.diff != null ? v.diff : (v.delta != null ? v.delta : 0);
                const pct = v.diff_pct != null ? v.diff_pct : (v.pct != null ? v.pct : 0);
                const isPos = delta >= 0;
                const isGood = isGoodWhenPositive ? isPos : !isPos;
                const icon = isPos ? 'fa-arrow-up' : 'fa-arrow-down';
                const color = isGood ? '#2E7D32' : '#C62828';
                const sign = isPos ? '+' : '';
                return `<span style="color: ${color}; font-weight: 600;"><i class="fa-solid ${icon}" style="font-size: 10px; margin-right: 3px;"></i>${sign}${pct}% (${formatCurrency(delta)})</span>`;
            };

            box.innerHTML = `
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Doanh thu thuần:</span>
                    ${formatDelta(variations.net_revenue, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Giá vốn COGS:</span>
                    ${formatDelta(variations.cogs, false)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Lợi nhuận gộp:</span>
                    ${formatDelta(variations.gross_profit, true)}
                </div>
                <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #E0E0E0; padding-bottom: 5px;">
                    <span style="color: #616161;">Chi phí vận hành OPEX:</span>
                    ${formatDelta(variations.opex, false)}
                </div>
                <div style="display: flex; justify-content: space-between; padding-top: 2px;">
                    <span style="color: #2E7D32; font-weight: 700;">Lợi nhuận sau CPVH:</span>
                    ${formatDelta(variations.profit_after_opex, true)}
                </div>
            `;"""

if old_var in content:
    content = content.replace(old_var, new_var)
    print("Enhanced renderCostsVariance!")

# Enhance renderCostsProductivity
old_prod = """            list.forEach(b => {
                html += `
                    <tr>
                        <td>
                            <strong style="font-size: 13px; color: #1565C0;">${b.branch_code}</strong> — ${b.branch_name}
                        </td>
                        <td style="text-align: center;">${b.area_sqm} m² / ${b.seating_capacity} ghế</td>
                        <td style="text-align: right; color: #D97706; font-weight: 600;">${b.rent_ratio_pct}%</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_sqm)}</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_seat)}</td>
                        <td style="text-align: center;">${b.staff_headcount} NV / ${b.total_hours_worked.toLocaleString()}h</td>
                        <td style="text-align: right; color: #2563EB; font-weight: 600;">${b.labor_ratio_pct}%</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_staff)}</td>
                        <td style="text-align: right; font-weight: 600;">${formatCurrency(b.rev_per_hour)}</td>
                        <td style="text-align: center; font-weight: 700; color: #2E7D32;">${b.orders_per_hour} đơn/h</td>
                    </tr>
                `;
            });"""

new_prod = """            list.forEach(b => {
                const seats = b.seat_capacity != null ? b.seat_capacity : (b.seating_capacity != null ? b.seating_capacity : 0);
                const hours = b.monthly_hours != null ? b.monthly_hours : (b.total_hours_worked != null ? b.total_hours_worked : 0);
                const rentRatio = b.rent_to_rev_pct != null ? b.rent_to_rev_pct : (b.rent_ratio_pct != null ? b.rent_ratio_pct : 0);
                const laborRatio = b.labor_to_rev_pct != null ? b.labor_to_rev_pct : (b.labor_ratio_pct != null ? b.labor_ratio_pct : 0);

                html += `
                    <tr>
                        <td>
                            <strong style="font-size: 13px; color: #1565C0;">${b.branch_code}</strong> — ${b.branch_name}
                        </td>
                        <td style="text-align: center;">${b.area_sqm} m² / ${seats} ghế</td>
                        <td style="text-align: right; color: #D97706; font-weight: 600;">${rentRatio}%</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_sqm)}</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_seat)}</td>
                        <td style="text-align: center;">${b.staff_headcount} NV / ${hours.toLocaleString()}h</td>
                        <td style="text-align: right; color: #2563EB; font-weight: 600;">${laborRatio}%</td>
                        <td style="text-align: right;">${formatCurrency(b.rev_per_staff)}</td>
                        <td style="text-align: right; font-weight: 600;">${formatCurrency(b.rev_per_hour)}</td>
                        <td style="text-align: center; font-weight: 700; color: #2E7D32;">${b.orders_per_hour} đơn/h</td>
                    </tr>
                `;
            });"""

if old_prod in content:
    content = content.replace(old_prod, new_prod)
    print("Enhanced renderCostsProductivity!")

with open(ADMIN_JS_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print("Saved frontend/admin/admin.js!")
