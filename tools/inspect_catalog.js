import fs from 'fs';

const obj = JSON.parse(fs.readFileSync('data/products_catalog.json', 'utf8'));
console.log("Keys:", Object.keys(obj));
const items = Array.isArray(obj) ? obj : obj.products || obj.data || [];
console.log("Items count:", items.length);
for (const p of items) {
    console.log(`ID: ${p.id} | Slug: ${p.slug} | Name: ${p.name} | Price: ${p.price}`);
    if (p.sizes && p.sizes.length) console.log('   Sizes:', p.sizes.map(s => `${s.id || s.name}: ${s.price}`).join(', '));
}
