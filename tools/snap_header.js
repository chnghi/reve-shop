import puppeteer from 'puppeteer';

async function main() {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setViewport({ width: 1400, height: 900 });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
    const header = await page.$('.main-header');
    if (header) {
        await header.screenshot({ path: 'C:/Users/Legion/.gemini/antigravity/brain/87cfc0c7-f18d-4184-ab4a-923a2f49b95a/current_header.png' });
    }
    await browser.close();
    console.log('Header screenshot saved!');
}

main().catch(console.error);
