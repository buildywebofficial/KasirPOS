const puppeteer = require('puppeteer');
const path = require('path');

const BASE = 'https://lokabrew.buildypos.store';
const OUT = '/root/POS---Kasir/public/storage/guide';

const PAGES = [
    { name: 'dashboard', path: '/dashboard', label: 'Dashboard' },
    { name: 'pos-main', path: '/pos', label: 'POS Kasir' },
    { name: 'products-list', path: '/products', label: 'Daftar Produk' },
    { name: 'sales-list', path: '/sales', label: 'Riwayat Penjualan' },
    { name: 'purchases-list', path: '/purchases', label: 'Pembelian' },
    { name: 'sales-tempo', path: '/sales-tempo', label: 'Penjualan Tempo' },
    { name: 'customers', path: '/customers', label: 'Pelanggan' },
    { name: 'suppliers', path: '/suppliers', label: 'Supplier' },
    { name: 'expenses', path: '/expenses', label: 'Biaya & Kasbon' },
    { name: 'vouchers', path: '/vouchers', label: 'Voucher' },
    { name: 'stock-transfers', path: '/stock-transfers', label: 'Transfer Stok' },
    { name: 'reports-profit', path: '/reports/profit-loss', label: 'Laporan Laba/Rugi' },
    { name: 'settings', path: '/settings', label: 'Pengaturan Toko' },
    { name: 'barcodes', path: '/barcodes', label: 'Barcode' },
];

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-gpu', '--window-size=1440,900'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    // Login
    console.log('Logging in...');
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0' });
    await page.type('input[type="email"], input[name="email"]', 'lokabrew1@gmail.com');
    await page.type('input[type="password"], input[name="password"]', '314ddTs/>x^z');
    await page.click('button[type="submit"], button:has-text("Sign In")');
    await page.waitForNavigation({ waitUntil: 'networkidle0' });
    console.log('Logged in successfully!');

    // Take screenshots
    for (const p of PAGES) {
        console.log(`Capturing: ${p.name} (${p.path})`);
        try {
            await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle0', timeout: 15000 });
            await page.waitForTimeout(1500); // Let animations settle
            await page.screenshot({
                path: path.join(OUT, `${p.name}.png`),
                fullPage: false,
            });
            console.log(`  -> ${p.name}.png saved`);
        } catch (e) {
            console.log(`  -> FAILED: ${e.message}`);
        }
    }

    await browser.close();
    console.log('Done! All screenshots captured.');
})();
