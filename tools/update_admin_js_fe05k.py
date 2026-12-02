path = 'frontend/admin/admin.js'
text = open(path, encoding='utf-8').read()

marker = '    async function exportReportsExcel(source = \'reports\') {'
idx = text.find(marker)
if idx == -1:
    raise RuntimeError('Could not find exportReportsExcel marker')

dss_controllers = '''    let _dssPeakChartInstance = null;

    async function renderDssPeakTab() {
        try {
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const dss = await ReveAdminAPI.getDecisionSupportData(scope);

            setElText('dssPeakHourLabel', `${dss.peakHour.label} (${dss.peakHour.avg_orders} đơn/ngày)`);
            setElText('dssPeakHourSub', `Doanh thu TB giờ đỉnh: ${formatCurrency(dss.peakHour.avg_revenue)}`);
            setElText('dssOffPeakHourLabel', `${dss.offPeakHour.label} (${dss.offPeakHour.avg_orders} đơn/ngày)`);
            setElText('dssOffPeakHourSub', `Gợi ý Flash Sale / Voucher kích cầu khung ${dss.offPeakHour.label}`);

            // Chart.js Mật độ giờ
            const ctx = document.getElementById('chartDssHourlyPeak')?.getContext('2d');
            if (ctx && typeof Chart !== 'undefined') {
                if (_dssPeakChartInstance) _dssPeakChartInstance.destroy();
                _dssPeakChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: dss.hourlySeries.map(h => h.label),
                        datasets: [
                            {
                                label: 'Đơn hàng TB/ngày',
                                data: dss.hourlySeries.map(h => h.avg_orders),
                                backgroundColor: 'rgba(140, 41, 46, 0.78)',
                                borderRadius: 4,
                                yAxisID: 'y'
                            },
                            {
                                type: 'line',
                                label: 'Doanh thu TB/giờ (VNĐ)',
                                data: dss.hourlySeries.map(h => h.avg_revenue),
                                borderColor: '#1565C0',
                                backgroundColor: 'transparent',
                                borderWidth: 2,
                                tension: 0.25,
                                yAxisID: 'y1'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            y: { position: 'left', title: { display: true, text: 'Đơn / ngày' }, grid: { color: '#F0E8DF' } },
                            y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: v => (v / 1000000).toFixed(1) + 'tr' } }
                        }
                    }
                });
            }

            // Bảng phân tích từng chi nhánh
            const tbody = document.getElementById('dssBranchPeakTbody');
            if (tbody) {
                tbody.innerHTML = dss.branchPeaks.map(b => `
                    <tr>
                        <td><strong>${escapeHtml(b.branch_code)}</strong> — ${escapeHtml(b.branch_name)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(b.avg_daily_orders)}</td>
                        <td><span style="color:#8C292E; font-weight:600;">${escapeHtml(b.top_peak_hours)}</span></td>
                        <td style="text-align:right;">${formatCurrency(b.peak_hour_revenue)}</td>
                        <td>${escapeHtml(b.offpeak_hour)}</td>
                        <td style="font-size:12px;">${escapeHtml(b.staffing_suggestion)}</td>
                    </tr>
                `).join('');
            }
        } catch (err) {
            console.error('[FE-05K] renderDssPeakTab error:', err);
        }
    }

    async function renderDssSeasonalityTab() {
        try {
            const scope = { marketId: state.currentMarket || 'all', branchCode: state.currentBranch || 'all' };
            const dss = await ReveAdminAPI.getDecisionSupportData(scope);

            const recTbody = document.getElementById('dssRecommendationsTbody');
            if (recTbody) {
                const priMap = { HIGH: { label: 'Cao', cls: 'badge-cancelled' }, MEDIUM: { label: 'Trung bình', cls: 'badge-pending' }, LOW: { label: 'Thấp', cls: 'badge-confirmed' } };
                const stMap = {
                    PENDING: { label: 'Chờ duyệt', cls: 'badge-pending', btnText: 'Đánh dấu Áp dụng', next: 'APPLIED' },
                    APPLIED: { label: 'Đã áp dụng', cls: 'badge-completed', btnText: 'Hoàn tác', next: 'PENDING' }
                };
                recTbody.innerHTML = dss.recommendations.map(rec => {
                    const p = priMap[rec.priority] || priMap.MEDIUM;
                    const s = stMap[rec.status] || stMap.PENDING;
                    return `
                        <tr>
                            <td><strong>${escapeHtml(rec.id)}</strong></td>
                            <td>${escapeHtml(rec.domain)}</td>
                            <td style="text-align:center;"><span class="badge-status ${p.cls}">${p.label}</span></td>
                            <td>
                                <div style="font-weight:700; color:var(--color-text); margin-bottom:3px;">${escapeHtml(rec.title)}</div>
                                <div style="font-size:11.5px; color:var(--color-text-subtle);">${escapeHtml(rec.evidence)}</div>
                            </td>
                            <td>
                                <div style="font-size:12px; margin-bottom:4px;">${escapeHtml(rec.action)}</div>
                                <button type="button" class="btn-link" style="font-size:11.5px; color:var(--color-primary); padding:0; background:none; border:none; cursor:pointer; text-decoration:underline;" onclick="ReveAdminApp.switchTab('${rec.targetView}')">Đi tới phân hệ xử lý &rarr;</button>
                            </td>
                            <td style="text-align:center;">
                                <div style="margin-bottom:4px;"><span class="badge-status ${s.cls}">${s.label}</span></div>
                                <button type="button" class="btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="ReveAdminApp.toggleDssRecommendation('${rec.id}', '${s.next}')">${s.btnText}</button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            const wMap = { HOT: 'Nắng nóng', SUNNY: 'Nắng ráo', CLOUDY: 'Nhiều mây', COOL: 'Se lạnh', RAINY: 'Mưa vừa', HEAVY_RAIN: 'Mưa lớn' };
            const mMap = { HCM: 'TP.HCM', HN: 'Hà Nội', DN: 'Đà Nẵng' };
            const wTbody = document.getElementById('dssWeatherTbody');
            if (wTbody) {
                wTbody.innerHTML = dss.weatherList.map(w => `
                    <tr>
                        <td><strong>${mMap[w.market_code] || w.market_code}</strong></td>
                        <td>${wMap[w.condition] || w.condition} <span style="font-size:11px; color:var(--color-text-muted);">(${w.avg_temp_max}°C)</span></td>
                        <td style="text-align:right;">${formatNumberVi(w.days)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(w.avg_daily_orders)}</td>
                        <td style="text-align:right; font-weight:600; color:var(--color-primary);">${formatCurrency(w.avg_daily_net_sales)}</td>
                    </tr>
                `).join('');
            }

            const eTbody = document.getElementById('dssEventsTbody');
            if (eTbody) {
                eTbody.innerHTML = dss.eventsList.map(e => `
                    <tr>
                        <td><strong>${escapeHtml(e.event_name)}</strong><div style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(e.notes || '')}</div></td>
                        <td style="white-space:nowrap; font-size:11.5px;">${escapeHtml(e.start_date)}<br/>&rarr; ${escapeHtml(e.end_date)}</td>
                        <td>${e.market_code === 'ALL' ? 'Toàn chuỗi' : (mMap[e.market_code] || e.market_code)}</td>
                        <td style="text-align:right; font-weight:600;">${formatNumberVi(e.avg_orders_day)}</td>
                        <td style="text-align:right; font-weight:600; color:#2E7D32;">${formatCurrency(e.total_net_sales)}</td>
                    </tr>
                `).join('');
            }
        } catch (err) {
            console.error('[FE-05K] renderDssSeasonalityTab error:', err);
        }
    }

    async function toggleDssRecommendation(recId, nextStatus) {
        try {
            await ReveAdminAPI.updateDssRecommendationStatus(recId, nextStatus);
            showToast(`Đã cập nhật trạng thái khuyến nghị ${recId}!`, 'success');
            await renderDssSeasonalityTab();
        } catch (err) {
            showToast('Lỗi cập nhật đề xuất: ' + err.message, 'error');
        }
    }

'''

text = text[:idx] + dss_controllers + text[idx:]

if 'toggleDssRecommendation,' not in text:
    text = text.replace(
        '        exportReportsExcel,',
        '        exportReportsExcel,\n        toggleDssRecommendation,'
    )

open(path, 'w', encoding='utf-8').write(text)
print('Updated admin.js successfully for FE-05K!')
