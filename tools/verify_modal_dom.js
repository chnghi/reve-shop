const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '../frontend/admin/index.html'), 'utf8');

const checks = [
    { name: 'modalAdjustPrice backdrop', test: html.includes('<div class="modal-backdrop" id="modalAdjustPrice">') },
    { name: 'btnOpenAdjustPrice ID', test: html.includes('id="btnOpenAdjustPrice"') },
    { name: 'btnSyncPosPricing ID', test: html.includes('id="btnSyncPosPricing"') },
    { name: 'btnSubmitAdjustPrice ID', test: html.includes('id="btnSubmitAdjustPrice"') },
    { name: 'pricingTabBtn-rules ID', test: html.includes('id="pricingTabBtn-rules"') },
    { name: 'formAdjustPrice exists', test: html.includes('id="formAdjustPrice"') },
    { name: 'adjustPriceItemSelect exists', test: html.includes('id="adjustPriceItemSelect"') },
    { name: 'adjustPriceNewInput exists', test: html.includes('id="adjustPriceNewInput"') },
    { name: 'adjustPriceConfirmCheck exists', test: html.includes('id="adjustPriceConfirmCheck"') }
];

let allPass = true;
checks.forEach(c => {
    if (c.test) {
        console.log(`[PASS] ${c.name}`);
    } else {
        console.error(`[FAIL] ${c.name}`);
        allPass = false;
    }
});

if (!allPass) process.exit(1);
console.log('ALL HTML MODAL AND BUTTON CHECKS PASSED!');
