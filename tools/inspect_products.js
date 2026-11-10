import fs from 'fs';

const text = fs.readFileSync('frontend/js/data/products.js', 'utf8');
const prods = [];
const regex = /{\s*id:\s*(\d+)[\s\S]*?slug:\s*["']([^"']+)["'][\s\S]*?name:\s*["']([^"']+)["'][\s\S]*?price:\s*(\d+)/g;
let m;
while ((m = regex.exec(text)) !== null) {
    prods.push({ id: parseInt(m[1]), slug: m[2], name: m[3], price: parseInt(m[4]) });
}

console.log("Found products:", prods.length);
for (const p of prods) {
    if (['phin-den-da', 'caphe-americano', 'americano', 'banh-chuoi-nuong', 'croissant-bo', 'nishio-matcha-latte', 'caphe-reve', 'tra-sen-vang', 'tiramisu', 'matcha-dau', 'reve-dau-kem-sua'].includes(p.slug)) {
        console.log(p);
    }
}
