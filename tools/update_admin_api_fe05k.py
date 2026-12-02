path = 'frontend/admin/admin-api.js'
text = open(path, encoding='utf-8').read()

# Add DSS methods right after exportReportsExcel
marker = '        exportReportToCSV: function (reportType = \'orders\', customOrders = null) {'
idx = text.find(marker)
if idx == -1:
    raise RuntimeError('Could not find exportReportToCSV marker')

dss_methods = '''        getDecisionSupportData: async function (scope = {}) {
            await simulateNetworkDelay(90);
            const bi = await this.ensureBiReportsLoaded();
            const scopedHourly = this._filterRowsByScope(bi.hourly_workload_nov || [], scope);

            // 1. Tổng hợp mật độ theo giờ (06:00 - 22:00)
            const hourMap = {};
            scopedHourly.forEach(h => {
                if (!hourMap[h.hour]) {
                    hourMap[h.hour] = { hour: h.hour, avg_orders: 0, avg_revenue: 0, avg_items: 0, total_orders_nov: 0, total_revenue_nov: 0 };
                }
                hourMap[h.hour].avg_orders += Number(h.avg_orders || 0);
                hourMap[h.hour].avg_revenue += Number(h.avg_revenue || 0);
                hourMap[h.hour].avg_items += Number(h.avg_items || 0);
                hourMap[h.hour].total_orders_nov += Number(h.total_orders_nov || 0);
                hourMap[h.hour].total_revenue_nov += Number(h.total_revenue_nov || 0);
            });
            const hourlySeries = Object.values(hourMap).sort((a, b) => a.hour - b.hour).map(h => ({
                ...h,
                label: `${String(h.hour).padStart(2, '0')}:00`,
                avg_orders: Number(h.avg_orders.toFixed(1)),
                avg_revenue: Math.round(h.avg_revenue)
            }));

            // Tìm giờ cao điểm & thấp điểm tổng hợp
            const sortedByOrders = [...hourlySeries].sort((a, b) => b.avg_orders - a.avg_orders);
            const peakHour = sortedByOrders[0] || { label: '08:00', avg_orders: 0, avg_revenue: 0 };
            const offPeakHour = sortedByOrders.filter(x => x.hour >= 7 && x.hour <= 21).slice(-1)[0] || sortedByOrders[sortedByOrders.length - 1] || { label: '22:00', avg_orders: 0, avg_revenue: 0 };

            // 2. Phân tích khung giờ vàng theo từng chi nhánh
            const branchMetaMap = {};
            (bi.branches || []).forEach(b => { branchMetaMap[b.code] = b; });
            const byBranchRaw = {};
            scopedHourly.forEach(h => {
                if (!byBranchRaw[h.branch_code]) byBranchRaw[h.branch_code] = [];
                byBranchRaw[h.branch_code].push(h);
            });
            const branchPeaks = Object.keys(byBranchRaw).sort().map(code => {
                const list = byBranchRaw[code];
                const sorted = [...list].sort((a, b) => b.avg_orders - a.avg_orders);
                const top3 = sorted.slice(0, 3).map(x => `${String(x.hour).padStart(2, '0')}h (${x.avg_orders} đ/ngày)`).join(', ');
                const low = [...list].filter(x => x.hour >= 8 && x.hour <= 20).sort((a, b) => a.avg_orders - b.avg_orders)[0];
                const peakRev = sorted[0] ? sorted[0].avg_revenue : 0;
                const totalDaily = list.reduce((s, x) => s + Number(x.avg_orders || 0), 0);
                const meta = branchMetaMap[code] || {};
                const suggestion = low
                    ? `Tăng cường Barista khung ${String(sorted[0]?.hour || 8).padStart(2, '0')}h–${String((sorted[0]?.hour || 8) + 2).padStart(2, '0')}h; chạy Happy Hour lúc ${String(low.hour).padStart(2, '0')}:00.`
                    : 'Duy trì phân ca hiện tại.';
                return {
                    branch_code: code,
                    branch_name: meta.name || code,
                    market_code: meta.market_code || '',
                    avg_daily_orders: Number(totalDaily.toFixed(1)),
                    top_peak_hours: top3,
                    peak_hour_revenue: peakRev,
                    offpeak_hour: low ? `${String(low.hour).padStart(2, '0')}:00 (${low.avg_orders} đ/ngày)` : '—',
                    staffing_suggestion: suggestion
                };
            });

            // 3. Thời tiết & Mùa vụ (lọc theo market nếu scope có chọn market/branch)
            let targetMarket = scope.marketId && scope.marketId !== 'all' ? scope.marketId : null;
            if (!targetMarket && scope.branchCode && scope.branchCode !== 'all') {
                targetMarket = (branchMetaMap[scope.branchCode] || {}).market_code || null;
            }
            const weatherList = (bi.weather_impact || []).filter(w => !targetMarket || w.market_code === targetMarket);
            const eventsList = (bi.calendar_events || []).filter(e => !targetMarket || e.market_code === 'ALL' || e.market_code === targetMarket);

            // 4. Đề xuất hành động định lượng (Deterministic Rule-based DSS từ dữ liệu V2)
            const savedStates = JSON.parse(localStorage.getItem(STORAGE_KEYS.DSS_ACTIONS) || '{}');
            const inactiveVoucher = (bi.voucher_performance || []).find(v => v.usage_count === 0);
            const topHighMarginProd = [...(bi.top_products_nov || [])].sort((a, b) => b.margin_pct - a.margin_pct)[0];
            const lowestMarginCombo = [...(bi.top_combos_nov || [])].sort((a, b) => a.margin_pct - b.margin_pct)[0];

            const recommendations = [
                {
                    id: 'DSS-01',
                    domain: 'Nhân sự & Phân ca',
                    priority: 'HIGH',
                    title: `Tối ưu nhân sự tại khung giờ cao điểm (${peakHour.label})`,
                    evidence: `Mật độ đạt ${peakHour.avg_orders} đơn/ngày (${peakHour.avg_revenue.toLocaleString('vi-VN')} đ/giờ) trong T11/2026 tại phạm vi đang xem.`,
                    action: 'Bố trí thêm 1 nhân viên pha chế/thu ngân gối ca qua khung giờ vàng; kiểm tra lại lịch phân ca tại FE-05J.',
                    targetView: 'employees'
                },
                {
                    id: 'DSS-02',
                    domain: 'Khuyến mãi & Giờ thấp điểm',
                    priority: 'HIGH',
                    title: inactiveVoucher
                        ? `Kích hoạt lại mã voucher ${inactiveVoucher.code} (0 lượt dùng) cho khung giờ ${offPeakHour.label}`
                        : `Đẩy mạnh ưu đãi khung giờ thấp điểm (${offPeakHour.label})`,
                    evidence: inactiveVoucher
                        ? `Mã ${inactiveVoucher.code} (${inactiveVoucher.name}) đang có 0 lượt sử dụng trong DB V2; giờ ${offPeakHour.label} chỉ đạt ${offPeakHour.avg_orders} đơn.`
                        : `Khung giờ ${offPeakHour.label} có lưu lượng thấp nhất trong khung phục vụ chính (${offPeakHour.avg_orders} đơn).`,
                    action: 'Thiết lập Flash Sale khung giờ 14:00–16:00 hoặc gắn phạm vi áp dụng cho mã ưu đãi tại phân hệ Khuyến mãi (FE-05E).',
                    targetView: 'promotions'
                },
                {
                    id: 'DSS-03',
                    domain: 'Thực đơn & Biên lợi nhuận',
                    priority: 'MEDIUM',
                    title: topHighMarginProd
                        ? `Đẩy mạnh bán chéo ${topHighMarginProd.name} (Biên LN ${topHighMarginProd.margin_pct}%)`
                        : 'Tối ưu danh mục biên lợi nhuận cao',
                    evidence: (topHighMarginProd && lowestMarginCombo)
                        ? `${topHighMarginProd.name} đạt biên LN gộp ${topHighMarginProd.margin_pct}% (${topHighMarginProd.qty.toLocaleString('vi-VN')} ly/T11), trong khi ${lowestMarginCombo.name} ở mức ${lowestMarginCombo.margin_pct}%.`
                        : 'Chênh lệch biên lợi nhuận giữa dòng Espresso/Matcha và một số Combo sáng.',
                    action: 'Gắn huy hiệu "Bán chạy / Gợi ý" trên POS & Website cho nhóm biên LN > 75%, đồng thời rà soát định lượng BOM của các Combo < 58%.',
                    targetView: 'combos'
                },
                {
                    id: 'DSS-04',
                    domain: 'Kênh Website & Thời tiết mưa',
                    priority: 'MEDIUM',
                    title: 'Dự phòng bao bì & tài xế giao hàng cho kịch bản Mưa lớn (HEAVY_RAIN)',
                    evidence: 'Dữ liệu 24 tháng ghi nhận 101 ngày mưa lớn tại TP.HCM và 46 ngày tại Đà Nẵng; nhu cầu đơn Website Giao hàng (121.142 đơn V2) tăng cao khi thời tiết xấu.',
                    action: 'Đảm bảo tồn kho ly PP/nắp chống tràn & túi giữ nhiệt đạt mức an toàn ở kho HCM và ĐN tại phân hệ Kho (FE-05F).',
                    targetView: 'inventory'
                },
                {
                    id: 'DSS-05',
                    domain: 'Mùa vụ & Sự kiện cuối năm',
                    priority: 'HIGH',
                    title: 'Chuẩn bị kế hoạch hàng hóa & ca làm cho Mùa Lễ Giáng Sinh & Tết 2026',
                    evidence: 'Theo lịch sự kiện DB V2, dịp Tết Ất Tỵ đạt bình quân 357 đơn/ngày toàn chuỗi và Giáng sinh đạt 274,5 đơn/ngày.',
                    action: 'Lập đơn đặt hàng sớm (PO) với nhà cung cấp trà/cà phê/bao bì tại FE-05M trước ngày 10/12 để tránh đứt gãy cung ứng.',
                    targetView: 'suppliers'
                }
            ].map(r => ({
                ...r,
                status: savedStates[r.id] || 'PENDING'
            }));

            return {
                hourlySeries,
                peakHour,
                offPeakHour,
                branchPeaks,
                weatherList,
                eventsList,
                recommendations
            };
        },

        updateDssRecommendationStatus: async function (recId, status) {
            await simulateNetworkDelay(60);
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.DSS_ACTIONS) || '{}');
            saved[recId] = status;
            localStorage.setItem(STORAGE_KEYS.DSS_ACTIONS, JSON.stringify(saved));
            this.logActivity({
                actionType: 'DSS_RECOMMENDATION_UPDATE',
                actionDesc: `Cập nhật trạng thái đề xuất quyết định ${recId} -> ${status}`,
                targetType: 'REPORT',
                targetId: recId,
                targetName: `Khuyến nghị ${recId}`,
                result: 'SUCCESS'
            });
            return { recId, status };
        },

'''

text = text[:idx] + dss_methods + text[idx:]

# Also enhance exportReportsExcel to include Sheet 4: Hỗ Trợ Quyết Định (DSS)
old_export_tail = "            const fileName = `reve_bao_cao_kinh_doanh_${periodKey}_${new Date().toISOString().slice(0, 10)}.xlsx`;"
new_export_tail = '''            // SHEET 4: HỖ TRỢ QUYẾT ĐỊNH (FE-05K)
            const dss = await this.getDecisionSupportData(scope);
            const sh4 = workbook.addWorksheet('Hỗ Trợ Quyết Định (DSS)');
            const h4 = sh4.addRow(['Mã Đề Xuất', 'Lĩnh Vực', 'Ưu Tiên', 'Tiêu Đề Khuyến Nghị', 'Căn Cứ Dữ Liệu DB V2', 'Hành Động Đề Xuất', 'Trạng Thái']);
            h4.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            h4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8C292E' } };
            dss.recommendations.forEach(rec => {
                sh4.addRow([rec.id, rec.domain, rec.priority, rec.title, rec.evidence, rec.action, rec.status]);
            });
            sh4.columns = [{ width: 12 }, { width: 22 }, { width: 10 }, { width: 34 }, { width: 42 }, { width: 42 }, { width: 14 }];

            const fileName = `reve_bao_cao_kinh_doanh_${periodKey}_${new Date().toISOString().slice(0, 10)}.xlsx`;'''

if old_export_tail not in text:
    raise RuntimeError('Could not find exportReportsExcel tail')
text = text.replace(old_export_tail, new_export_tail)
text = text.replace('return { success: true, fileName, workbookSheets: 3 };', 'return { success: true, fileName, workbookSheets: 4 };')

open(path, 'w', encoding='utf-8').write(text)
print('Updated admin-api.js successfully for FE-05K!')
