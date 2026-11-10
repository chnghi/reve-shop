import fs from 'fs';

const dir = 'frontend/pages';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
for (const f of files) {
    const content = fs.readFileSync(dir + '/' + f, 'utf8');
    const hasActions = content.includes('header-actions');
    const hasLang = content.includes('langSwitcher');
    const hasCart = content.includes('cart-action-btn');
    const hasAccount = content.includes('headerUserAccount');
    console.log(f.padEnd(20), { hasActions, hasLang, hasCart, hasAccount });
}
