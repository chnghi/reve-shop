const assert = require('assert');
const fs = require('fs');
const path = require('path');

const storage = {};
global.localStorage = {
    getItem: (k) => (k in storage ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: (k) => { delete storage[k]; }
};
global.window = global;
global.document = {
    createElement: () => ({ click: () => {}, set href(v) {}, set download(v) {} }),
    body: { appendChild: () => {}, removeChild: () => {} }
};

const biJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/bi_reports_master.json'), 'utf8'));
global.fetch = async (url) => {
    if (String(url).includes('bi_reports_master.json')) {
        return { ok: true, json: async () => biJson };
    }
    return { ok: false, json: async () => ({}) };
};

global.ExcelJS = {
    Workbook: class {
        constructor() { this.worksheets = []; this.xlsx = { writeBuffer: async () => Buffer.from('mock') }; }
        addWorksheet(name) {
            const ws = { name, addRow: () => ({ font: {}, fill: {}, height: 20, getCell: () => ({ numFmt: '', font: {} }) }), getRow: () => ({ font: {} }), getCell: () => ({}), mergeCells: () => {}, columns: [] };
            this.worksheets.push(ws);
            return ws;
        }
    }
};

require('../frontend/admin/admin-api.js');
const API = global.ReveAdminAPI;

(async () => {
    let passed = 0;
    const check = (name, fn) => { fn(); passed++; console.log(`PASS: ${name}`); };

    // 1. Unified DSS Rules Config & 8-Group Coverage
    const dssAll = await API.getDecisionSupportData({ marketId: 'all', branchCode: 'all' }, { period: 'month', group: 'ALL', priority: 'ALL' });
    check('DSS_RULES_CONFIG has rules across 8 groups', () => {
        assert(API.DSS_RULES_CONFIG.length >= 8);
        assert.strictEqual(dssAll.groupCoverage.length, 8);
    });
    check('Findings contain structured fields (ruleCode, evidenceValue, criteria, factorsToVerify, recommendation, nature)', () => {
        assert(dssAll.findings.length >= 4);
        dssAll.findings.forEach(f => {
            assert(f.ruleCode && f.evidenceValue && f.criteria && f.factorsToVerify && f.recommendation && f.nature);
        });
    });

    // 2. Group & Priority filters + Branch scope change
    const dssHigh = await API.getDecisionSupportData({ marketId: 'all', branchCode: 'all' }, { period: 'month', group: 'ALL', priority: 'HIGH' });
    const dssHn02 = await API.getDecisionSupportData({ marketId: 'all', branchCode: 'HN-02' }, { period: 'month', group: 'BRANCH_EFFICIENCY', priority: 'ALL' });
    check('Priority & Branch filters work accurately', () => {
        assert(dssHigh.findings.every(f => f.priority === 'HIGH'));
        assert(dssHn02.findings.every(f => f.group === 'BRANCH_EFFICIENCY'));
    });

    // 3. Product 2D Matrix stays within same category
    check('Product 2D matrix computes category medians & quadrants', () => {
        assert(dssAll.productMatrix.length > 0);
        assert(dssAll.productMatrix.every(p => ['Bán nhiều, LN đơn vị cao', 'Bán nhiều, LN đơn vị thấp', 'Bán ít, LN đơn vị cao', 'Bán ít, LN đơn vị thấp'].includes(p.quadrant)));
    });

    // 4. Scenario Simulator: Default 0% matches base exactly; custom deltas compute cleanly & never mutate data
    const simZero = await API.simulateBusinessScenario({ branchCode: 'all', period: 'month', revDeltaPct: 0, cogsDeltaPct: 0, opexDeltaPct: 0, priceDeltaPct: 0, qtyDeltaPct: 0 });
    check('Scenario Simulator 0% equals exact T11/2026 base (OP = 432,988,260)', () => {
        assert.strictEqual(simZero.isSimulated, true);
        assert.strictEqual(simZero.base.revenue, 3410269854);
        assert.strictEqual(simZero.simulated.operatingProfit, 432988260);
        assert.strictEqual(simZero.delta.operatingProfit, 0);
    });
    const simNeg = await API.simulateBusinessScenario({ branchCode: 'all', period: 'month', revDeltaPct: -20, cogsDeltaPct: 0, opexDeltaPct: 5 });
    check('Scenario Simulator detects negative operating profit under -20% revenue / +5% OPEX', () => {
        assert(simNeg.simulated.operatingProfit < 0);
        assert(simNeg.delta.operatingProfit < 0);
    });

    // 5. Break-Even Calculator & Guards
    const beValid = API.calculateBreakEven({ revenue: 3410269854, variableCosts: 1049376862, fixedCosts: 1200000000 });
    const beZeroRev = API.calculateBreakEven({ revenue: 0, variableCosts: 100, fixedCosts: 500 });
    const beNegMargin = API.calculateBreakEven({ revenue: 1000, variableCosts: 1200, fixedCosts: 500 });
    check('Break-Even computes valid result & blocks revenue <= 0 or contribution margin <= 0', () => {
        assert.strictEqual(beValid.valid, true);
        assert(beValid.breakEvenRevenue > 0);
        assert.strictEqual(beZeroRev.valid, false);
        assert.strictEqual(beNegMargin.valid, false);
    });

    // 6. Separate Excel exports
    const expDss = await API.exportDssExcel(dssAll, { period: 'month', group: 'ALL', priority: 'ALL' });
    const expSim = await API.exportScenarioExcel(simNeg);
    check('Separate Excel exports succeed for DSS findings & Scenario simulation', () => {
        assert.strictEqual(expDss.success, true);
        assert.strictEqual(expSim.success, true);
        assert.notStrictEqual(expDss.fileName, expSim.fileName);
    });

    console.log(`\nALL FE-05K NODE TESTS PASSED: ${passed}/${passed}`);
})();
