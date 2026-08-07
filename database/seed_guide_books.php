<?php
/**
 * Generator konten Guide Book per-plan (central DB `plans.guide_book`).
 *
 * Jalankan di dalam container app:
 *   docker exec pos---kasir-app-1 php /var/www/html/database/seed_guide_books.php
 *
 * Idempoten: menimpa guide_book plan 1/2/3 dengan konten lengkap sesuai fitur masing-masing.
 * Style: teks + ikon (emoji sebagai penanda ringan, aman untuk HTML) + placeholder gambar
 *        berupa blok "[Gambar: ...]" yang bisa diganti screenshot asli lewat editor TipTap.
 */

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Plan;

/* ------------------------------------------------------------------ helpers */

/** Kotak placeholder untuk screenshot (bisa diganti gambar asli nanti). */
function ph(string $caption): string
{
    return '<p style="margin:0.8rem 0;padding:1rem 1.25rem;border:2px dashed #cbd5e1;border-radius:0.75rem;'
        . 'background:#f8fafc;color:#64748b;font-size:0.85rem;text-align:center;">'
        . '🖼️ <strong>[Gambar: ' . e($caption) . ']</strong><br>'
        . '<span style="font-size:0.75rem;">Ganti dengan tangkapan layar (screenshot) asli di editor Panduan.</span>'
        . '</p>';
}

/** Blok tips/catatan. */
function tip(string $html): string
{
    return '<blockquote>💡 <strong>Tips:</strong> ' . $html . '</blockquote>';
}

function warn(string $html): string
{
    return '<blockquote>⚠️ <strong>Perhatian:</strong> ' . $html . '</blockquote>';
}

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}

/* ------------------------------------------------------------- intro header */

function intro(string $planName, string $summary): string
{
    return <<<HTML
<h1>📘 Panduan Penggunaan — {$planName}</h1>
<p>Selamat datang di <strong>BuildyPOS</strong>! Panduan ini menjelaskan cara memakai setiap fitur yang tersedia
pada paket <strong>{$planName}</strong> Anda, lengkap dengan alur langkah demi langkah sampai ke tombol-tombolnya.
{$summary}</p>
<blockquote>🧭 <strong>Navigasi:</strong> Semua menu ada di <strong>sidebar kiri</strong> (desktop) atau menu <strong>☰</strong> (mobile).
Judul di tiap bagian panduan ini mengikuti nama menu aslinya.</blockquote>
<hr>
HTML;
}

/* ----------------------------------------------------------- per-feature docs
 * Kunci array = key fitur di tabel plans.features.
 * Nilai = potongan HTML panduan fitur tsb.
 */

$F = [];

/* ---- POS ---- */
$F['pos'] = '<h2>🛒 POS Kasir</h2>'
. '<p>Layar utama untuk melayani transaksi penjualan. Buka lewat menu <strong>POS Kasir</strong> di sidebar.</p>'
. ph('Tampilan utama POS Kasir — daftar produk di kiri, keranjang di kanan')
. '<h3>1. Buka Shift Kasir</h3>'
. '<p>Saat pertama masuk POS, layar terkunci dengan judul <strong>“Akses POS Terkunci”</strong>. Anda wajib membuka shift dulu:</p>'
. '<ol>'
. '<li>Isi kolom <strong>“Uang Fisik Modal Laci (Rp)”</strong> dengan jumlah uang tunai awal di laci.</li>'
. '<li>Klik tombol biru <strong>“Buka Shift Kasir Sekarang”</strong>. Layar POS langsung terbuka.</li>'
. '</ol>'
. tip('Modal laci dipakai sistem untuk menghitung selisih uang saat tutup shift, jadi isi seakurat mungkin.')
. '<h3>2. Menambahkan Produk ke Keranjang</h3>'
. '<ul>'
. '<li>Ketik di kotak <strong>“Cari produk atau scan barcode…”</strong> (atau tekan <strong>F1</strong> untuk langsung fokus ke sana), lalu scan/ketik nama produk.</li>'
. '<li>Klik kartu produk untuk memasukkannya ke <strong>Keranjang</strong> di panel kanan.</li>'
. '<li>Gunakan tab kategori (<strong>“Semua”</strong> + nama kategori) untuk menyaring produk.</li>'
. '<li>Jika produk punya varian, muncul pop-up <strong>“Pilih Varian”</strong> — pilih salah satu. Jika ada tambahan/topping, muncul <strong>“Custom: …”</strong> (opsi bertanda <strong>“Wajib”</strong> harus dipilih), lalu klik <strong>“Tambahkan ke Keranjang”</strong>.</li>'
. '</ul>'
. '<h3>3. Mengatur Keranjang</h3>'
. '<ul>'
. '<li>Ubah jumlah item dengan tombol <strong>+</strong> / <strong>−</strong> pada tiap baris.</li>'
. '<li><strong>“Hapus Semua”</strong> untuk mengosongkan keranjang.</li>'
. '<li>Isi <strong>“Diskon (%/Rp)”</strong> dan <strong>“Pajak (%/Rp)”</strong> bila perlu.</li>'
. '<li>Pilih pelanggan di <strong>“Pelanggan Umum”</strong> (klik untuk ganti ke member tertentu).</li>'
. '</ul>'
. ph('Panel keranjang dengan diskon, pajak, dan tombol Bayar')
. '<h3>4. Pembayaran</h3>'
. '<ol>'
. '<li>Klik tombol besar <strong>“Bayar — {total}”</strong> (atau tekan <strong>F8</strong>/<strong>F2</strong>).</li>'
. '<li>Di pop-up <strong>“Pembayaran”</strong>, pilih metode bayar, isi <strong>“Jumlah Bayar”</strong> (atau klik nominal uang cepat). Kolom <strong>“Kembalian”</strong> terhitung otomatis.</li>'
. '<li>Klik <strong>“Proses Pembayaran”</strong>. Muncul <strong>“Transaksi Berhasil!”</strong> dengan pilihan <strong>“Cetak Struk”</strong> dan <strong>“Transaksi Baru”</strong>.</li>'
. '</ol>'
. tip('Tekan <strong>F4</strong> untuk <strong>Simpan Bill</strong> (menyimpan pesanan tanpa membayar dulu — cocok untuk pelanggan yang masih menambah pesanan).')
. '<h3>5. Tutup Shift</h3>'
. '<p>Di akhir jam kerja klik <strong>“Tutup Shift”</strong>. Isi <strong>“Total Uang Fisik Aktual”</strong> sesuai hitungan uang di laci, sistem membandingkan dengan <strong>“Estimasi Uang di Laci (Sistem)”</strong>, lalu klik <strong>“Selesaikan Shift”</strong>.</p>'
. warn('Selalu tutup shift sebelum pergantian kasir agar laporan uang laci akurat.');

/* ---- Inventory / Produk ---- */
$F['inventory'] = '<h2>📦 Produk (Inventory)</h2>'
. '<p>Kelola daftar barang jualan. Buka menu <strong>Produk → Daftar Produk</strong>.</p>'
. ph('Halaman Daftar Produk dengan filter dan tombol Tambah Produk')
. '<h3>Menambah Produk Baru</h3>'
. '<ol>'
. '<li>Klik tombol <strong>“Tambah Produk”</strong> (kanan atas).</li>'
. '<li>Bagian <strong>Informasi Dasar</strong>: isi <strong>“Nama Produk”</strong> (wajib), <strong>Barcode</strong> (bisa dibiarkan auto), <strong>Kode Produk</strong>, <strong>Kategori</strong>, dan <strong>Satuan</strong> (wajib).</li>'
. '<li>Bagian <strong>Harga</strong>: isi <strong>“Harga Beli”</strong> dan <strong>“Harga Jual”</strong> (wajib), serta <strong>“Stok Minimum”</strong>. <strong>Margin</strong> dihitung otomatis.</li>'
. '<li>Isi <strong>Stok Awal per Gudang</strong>. Aktifkan <strong>“Produk Varian”</strong> bila produk punya varian (mis. ukuran/warna) lalu klik <strong>“Tambah Varian Baru”</strong>.</li>'
. '<li>Klik <strong>“Simpan Produk”</strong>.</li>'
. '</ol>'
. '<h3>Filter, Import & Export</h3>'
. '<ul>'
. '<li>Gunakan kotak <strong>“Cari nama, barcode, kode…”</strong>, filter kategori, dan filter <strong>“Stok Rendah”</strong>.</li>'
. '<li><strong>“Export Excel”</strong> mengunduh seluruh produk; <strong>“Import Excel”</strong> menambah massal (unduh template dulu di dalam pop-up Import, isi, lalu unggah <code>.xlsx</code> dan klik <strong>“Import Data”</strong>).</li>'
. '<li>Ikon edit/hapus ada di kolom aksi tiap baris.</li>'
. '</ul>'
. tip('Arahkan kursor ke angka stok untuk melihat rincian stok per gudang.');

$F['inventory'] .= '<h3>Kategori</h3>'
. '<p>Buka <strong>Produk → Kategori</strong> untuk mengelompokkan produk. Klik <strong>Tambah</strong>, isi nama kategori, simpan. Kategori muncul sebagai tab filter di POS.</p>';

/* ---- Customers ---- */
$F['customers'] = '<h2>👥 Pelanggan (CRM)</h2>'
. '<p>Simpan data pelanggan untuk riwayat belanja, member, dan piutang. Buka menu <strong>Pelanggan</strong>.</p>'
. ph('Daftar pelanggan dengan tombol Tambah Pelanggan')
. '<ol>'
. '<li>Klik <strong>“Tambah Pelanggan”</strong>.</li>'
. '<li>Isi <strong>Nama</strong> (wajib), <strong>Telepon</strong>, <strong>Email</strong>, <strong>Alamat</strong>, dan <strong>Tipe</strong> (Umum / Member / Reseller).</li>'
. '<li>Klik <strong>“Simpan”</strong>.</li>'
. '</ol>'
. '<p>Gunakan kotak pencarian untuk mencari pelanggan; ikon edit/hapus tersedia di kolom Aksi. Pelanggan yang tersimpan bisa dipilih langsung di layar POS.</p>';

/* ---- Reports ---- */
$F['reports'] = '<h2>📊 Laporan & Analitik</h2>'
. '<p>Menu <strong>Laporan</strong> berisi beberapa sub-laporan. Tiap laporan punya filter rentang tanggal di bagian atas.</p>'
. '<ul>'
. '<li><strong>Penjualan Per Invoice</strong> — daftar transaksi penjualan per nota.</li>'
. '<li><strong>Penjualan Per Item</strong> — rekap barang terjual (kuantitas & omzet).</li>'
. '<li><strong>Pembelian Per Invoice</strong> — daftar pembelian ke supplier.</li>'
. '<li><strong>Laba / Rugi (P&L)</strong> — ringkasan pendapatan, HPP, biaya, dan laba bersih.</li>'
. '<li><strong>Aging Piutang</strong> — umur piutang pelanggan (jatuh tempo 30/60/90 hari).</li>'
. '</ul>'
. ph('Contoh laporan Laba/Rugi dengan filter tanggal')
. tip('Atur tanggal <strong>Dari</strong>–<strong>Sampai</strong> lalu laporan diperbarui otomatis. Banyak laporan bisa diekspor/di-print.');

/* ---- Settings ---- */
$F['settings'] = '<h2>⚙️ Pengaturan Toko</h2>'
. '<p>Buka <strong>Setting → Pengaturan</strong>. Halaman ini punya beberapa tab:</p>'
. '<ul>'
. '<li><strong>Toko</strong> — Nama Toko, Alamat, Telepon, Email, NPWP, unggah <strong>Logo</strong> (maks 2MB), dan sakelar fitur: manajemen meja, tipe order, open bill, varian, KDS, KOT.</li>'
. '<li><strong>Pembayaran</strong> — kelola metode bayar (Tambah, aktif/nonaktif, hapus).</li>'
. '<li><strong>Transaksi</strong> — payment gateway (Midtrans), format diskon &amp; pajak, nilai pajak global.</li>'
. '<li><strong>Struk</strong> — header/footer struk, tampilkan logo, ukuran kertas (58mm / 80mm / A4).</li>'
. '<li><strong>Printer</strong> — cetak otomatis &amp; printer Bluetooth.</li>'
. '<li><strong>Notifikasi</strong> — peringatan stok menipis &amp; jatuh tempo piutang.</li>'
. '</ul>'
. '<p>Setelah mengubah, klik <strong>“Simpan Pengaturan”</strong>.</p>'
. ph('Tab Pengaturan Toko beserta sakelar fitur')
. tip('Ganti <strong>Nama Toko</strong> di sini agar judul tab browser dan struk memakai nama toko Anda.');

/* ---- User management ---- */
$F['user-management'] = '<h2>🔐 User & Hak Akses</h2>'
. '<p>Buka <strong>Setting → User</strong> dan <strong>Setting → Role &amp; Permission</strong> untuk mengatur akun staf.</p>'
. '<h3>Menambah User</h3>'
. '<ol>'
. '<li>Di <strong>User</strong>, klik <strong>Tambah</strong>, isi nama, email, password, dan pilih <strong>Role</strong>.</li>'
. '<li>Simpan. Staf bisa login memakai email &amp; password tersebut.</li>'
. '</ol>'
. '<h3>Role &amp; Permission</h3>'
. '<p>Di <strong>Role &amp; Permission</strong>, buat peran (mis. Kasir, Manajer) lalu centang izin yang boleh diakses peran itu. User mewarisi izin sesuai role-nya.</p>'
. warn('Batasi akses menu sensitif (laporan, pengaturan, hapus data) hanya untuk peran manajemen.');

/* ---- Barcodes ---- */
$F['barcodes'] = '<h2>🏷️ Cetak Barcode</h2>'
. '<p>Buka <strong>Produk → Cetak Barcode</strong> untuk mencetak label harga/barcode.</p>'
. '<ol>'
. '<li>Cari produk di kotak <strong>“Cari nama produk, barcode, atau kode produk…”</strong>.</li>'
. '<li>Klik ikon <strong>+</strong> pada produk untuk memasukkannya ke <strong>Antrian Cetak</strong> (panel kanan).</li>'
. '<li>Atur jumlah salinan per produk, dan pilih <strong>Ukuran Label</strong> (Kecil 35×22mm / Sedang 50×30mm / Besar 70×40mm).</li>'
. '<li>Klik <strong>“Cetak (N label)”</strong> — jendela cetak browser terbuka berisi label siap print.</li>'
. '</ol>'
. ph('Antrian cetak barcode dengan pilihan ukuran label');

/* ---- Suppliers ---- */
$F['suppliers'] = '<h2>🚚 Supplier</h2>'
. '<p>Buka menu <strong>Supplier</strong> untuk mendata pemasok barang.</p>'
. '<ol>'
. '<li>Klik <strong>Tambah</strong>, isi nama supplier, kontak, telepon, dan alamat.</li>'
. '<li>Simpan. Supplier ini bisa dipilih saat membuat <strong>Pembelian (Purchase Order)</strong>.</li>'
. '</ol>'
. '<p>Gunakan pencarian untuk menemukan supplier; edit/hapus lewat kolom aksi.</p>';

/* ---- Purchases ---- */
$F['purchases'] = '<h2>🧾 Pembelian (Purchase Order)</h2>'
. '<p>Catat pembelian stok dari supplier. Buka <strong>Pembelian → Daftar Pembelian</strong>, lalu tombol buat PO baru.</p>'
. ph('Form Purchase Order baru')
. '<ol>'
. '<li>Di <strong>Informasi Pembelian</strong>: pilih <strong>Supplier</strong>, <strong>Gudang</strong> tujuan, <strong>Tanggal</strong>, dan <strong>Status</strong> (Diterima / Dipesan).</li>'
. '<li>Di <strong>Item Pembelian</strong>: ketik pada <strong>“Cari produk untuk ditambahkan…”</strong>, klik hasil untuk menambah baris. Atur <strong>Harga</strong>, <strong>Qty</strong>, dan <strong>Diskon</strong> per baris.</li>'
. '<li>Di panel <strong>Pembayaran</strong>: isi <strong>“Jumlah Bayar”</strong>, <strong>Diskon</strong>, <strong>Pajak</strong>, dan <strong>Catatan</strong>. Panel <strong>Ringkasan</strong> menghitung Subtotal &amp; Total.</li>'
. '<li>Klik <strong>“Simpan PO”</strong>. Jika status <strong>Diterima</strong>, stok gudang otomatis bertambah.</li>'
. '</ol>'
. tip('Status <strong>Dipesan</strong> dipakai bila barang belum datang — stok belum ditambahkan sampai diterima.');

/* ---- Purchase returns ---- */
$F['purchase-returns'] = '<h2>↩️ Retur Pembelian</h2>'
. '<p>Buka <strong>Pembelian → Retur Pembelian</strong> untuk mengembalikan barang ke supplier (rusak/salah kirim).</p>'
. '<ol>'
. '<li>Buat retur baru, pilih <strong>pembelian/invoice</strong> asalnya.</li>'
. '<li>Tentukan item &amp; jumlah yang diretur.</li>'
. '<li>Simpan — stok gudang otomatis berkurang sesuai barang yang dikembalikan.</li>'
. '</ol>';

/* ---- Sale returns ---- */
$F['sale-returns'] = '<h2>🔄 Retur Penjualan</h2>'
. '<p>Buka <strong>Penjualan → Retur Penjualan</strong> untuk memproses barang yang dikembalikan pelanggan.</p>'
. '<ol>'
. '<li>Buat retur baru, cari <strong>invoice penjualan</strong> asalnya.</li>'
. '<li>Pilih item &amp; jumlah yang diretur.</li>'
. '<li>Simpan — stok kembali bertambah dan nilai retur tercatat.</li>'
. '</ol>';

/* ---- Sales tempo ---- */
$F['sales-tempo'] = '<h2>💳 Penjualan Tempo (Piutang)</h2>'
. '<p>Kelola penjualan yang dibayar bertahap/berhutang. Buka <strong>Penjualan → Penjualan Tempo</strong>.</p>'
. ph('Halaman Penjualan Tempo dengan kartu ringkasan piutang')
. '<ul>'
. '<li>Tiga kartu ringkasan di atas: <strong>Total Piutang</strong>, <strong>Jatuh Tempo</strong>, dan <strong>Mendekati Jatuh Tempo</strong>.</li>'
. '<li>Filter status: <strong>Belum Lunas / Jatuh Tempo / Mendekati / Lunas</strong>, atau cari invoice/pelanggan.</li>'
. '<li>Klik ikon <strong>mata</strong> (Aksi) untuk membuka detail dan <strong>menambah pembayaran cicilan</strong>. Kolom <strong>Sisa</strong> menunjukkan piutang tersisa.</li>'
. '</ul>'
. tip('Transaksi masuk ke sini saat di POS pelanggan membayar sebagian (status <strong>Sebagian</strong>) atau belum bayar.');

/* ---- Expenses ---- */
$F['expenses'] = '<h2>💸 Biaya &amp; Kasbon</h2>'
. '<p>Catat pengeluaran tunai dari laci kasir (listrik, parkir, kasbon pegawai, dll). Buka menu <strong>Biaya &amp; Kasbon</strong>.</p>'
. '<ol>'
. '<li>Klik <strong>“Catat Pengeluaran”</strong>.</li>'
. '<li>Isi <strong>Tanggal</strong>, <strong>Jenis Biaya</strong> (Operasional / Kasbon Pegawai / Lainnya), <strong>Nominal (Rp)</strong>, dan <strong>Keterangan</strong>.</li>'
. '<li>Klik <strong>“Simpan Pengeluaran”</strong>.</li>'
. '</ol>'
. warn('Pengeluaran yang dicatat saat shift berjalan otomatis <strong>mengurangi</strong> saldo uang fisik laci pada shift tersebut (ditandai <em>[Shift Terpotong]</em>).');

/* ---- Vouchers ---- */
$F['vouchers'] = '<h2>🎟️ Voucher &amp; Promo</h2>'
. '<p>Buat kode promo/diskon untuk pelanggan. Buka menu <strong>Voucher &amp; Promo</strong>.</p>'
. '<ol>'
. '<li>Klik <strong>“Tambah Voucher”</strong>.</li>'
. '<li>Isi <strong>Kode Voucher</strong> (unik, mis. <code>DISKON20</code>), <strong>Nama Promo</strong>, <strong>Tipe Diskon</strong> (Nominal Rp / Persentase %) dan <strong>Nilai Diskon</strong>.</li>'
. '<li>Opsional: <strong>Minimal Belanja</strong>, <strong>Berlaku Dari/Sampai</strong>, dan <strong>Batas Maksimal Pemakaian</strong> (kosong = tanpa batas).</li>'
. '<li>Aktifkan <strong>“Voucher Aktif”</strong>, lalu <strong>“Simpan Voucher”</strong>.</li>'
. '</ol>'
. '<p>Di POS, pelanggan memakainya lewat kolom <strong>“Kode Voucher / Promo”</strong> lalu klik <strong>“Pakai”</strong>.</p>';

/* ---- Stock opnames ---- */
$F['stock-opnames'] = '<h2>📋 Penyesuaian Stok (Stock Opname)</h2>'
. '<p>Cocokkan stok fisik dengan sistem. Buka <strong>Produk → Penyesuaian Stok</strong>, lalu buat penyesuaian baru.</p>'
. ph('Form penyesuaian stok dengan daftar produk')
. '<ol>'
. '<li>Pilih <strong>Gudang</strong> (wajib) dan <strong>Tanggal Penyesuaian</strong>.</li>'
. '<li>Pada tiap produk, pilih tipe <strong>“Tambah (+)”</strong> atau <strong>“Kurang (−)”</strong>, isi <strong>Qty</strong>, dan <strong>Alasan</strong> (opsional). Kolom <strong>Stok Sistem</strong> menampilkan angka saat ini.</li>'
. '<li>Klik <strong>“Simpan Opname”</strong>. Stok gudang menyesuaikan.</li>'
. '</ol>'
. '<p>Riwayat setiap perubahan stok bisa dilihat di <strong>Produk → Riwayat Mutasi</strong>.</p>';

/* ---- Stock transfers ---- */
$F['stock-transfers'] = '<h2>🔀 Transfer Barang Antar Gudang</h2>'
. '<p>Pindahkan stok dari satu gudang ke gudang lain. Buka <strong>Gudang → Transfer Barang</strong>, lalu buat transfer baru.</p>'
. '<ol>'
. '<li>Pilih <strong>“Dari Gudang”</strong> dan <strong>“Ke Gudang”</strong> (harus berbeda).</li>'
. '<li>Di <strong>Tambah Produk</strong>, cari produk lalu klik untuk memasukkannya ke <strong>Item Transfer</strong>. Atur <strong>Qty</strong> tiap baris.</li>'
. '<li>Isi <strong>Tanggal Transfer</strong> &amp; <strong>Catatan</strong>, lihat <strong>Total Item/Qty</strong> di ringkasan, lalu klik <strong>“Simpan Transfer”</strong>.</li>'
. '</ol>';

/* ---- Warehouses ---- */
$F['warehouses'] = '<h2>🏬 Gudang (Multi-Lokasi)</h2>'
. '<p>Kelola banyak lokasi penyimpanan/toko. Buka <strong>Gudang → Daftar Gudang</strong>.</p>'
. '<ol>'
. '<li>Klik <strong>Tambah</strong>, isi nama gudang, alamat, dan keterangan.</li>'
. '<li>Simpan. Gudang baru bisa dipilih saat input produk, pembelian, penjualan, transfer, dan opname.</li>'
. '</ol>'
. tip('Di layar POS, kasir dapat memilih gudang aktif lewat selektor gudang untuk memakai stok lokasi yang benar.');

/* ---------------------------------------------------------------- KDS (bonus)
 * KDS bukan fitur plan, tapi menu selalu ada. Sertakan bila plan punya `pos`.
 */
$KDS = '<h2>🍳 Dapur (KDS — Kitchen Display System)</h2>'
. '<p>Layar pesanan untuk dapur. Buka menu <strong>Dapur (KDS)</strong>. Halaman <strong>menyegar otomatis tiap 10 detik</strong>.</p>'
. '<p>Tiap pesanan tampil sebagai kartu berisi tipe order (Dine In/Takeaway/Delivery), nomor meja, waktu, item &amp; catatan. Alur tombol:</p>'
. '<ul>'
. '<li><strong>“Mulai Siapkan”</strong> — menandai pesanan sedang dimasak.</li>'
. '<li><strong>“Siap Saji”</strong> — menandai pesanan selesai; <strong>“Batal”</strong> mengembalikan ke antrean.</li>'
. '</ul>'
. warn('KDS aktif bila sakelar <strong>KDS</strong> dinyalakan di <strong>Setting → Pengaturan → Toko</strong>.');

/* --------------------------------------------------------- dashboard (bonus) */
$DASH = '<h2>🏠 Dashboard</h2>'
. '<p>Halaman ringkasan bisnis. Pilih periode di kanan atas (<strong>Hari Ini / 7 Hari Terakhir / Bulan Ini / Bulan Lalu / Tahun Ini</strong>).</p>'
. '<p>Berisi kartu statistik utama, grafik <strong>Tren Penjualan</strong>, komposisi &amp; stok barang, daftar <strong>Piutang</strong>, produk &amp; pelanggan terlaris, serta <strong>Penjualan Terbaru</strong>.</p>'
. ph('Dashboard dengan kartu statistik dan grafik');

/* ------------------------------------------------------------------ closing */
$CLOSING = '<hr><h2>❓ Butuh Bantuan?</h2>'
. '<p>Setiap halaman punya pola yang sama: tombol <strong>Tambah</strong> di kanan atas, kotak <strong>pencarian</strong>, dan ikon <strong>edit/hapus</strong> di kolom aksi. '
. 'Bila menu tertentu tidak muncul, kemungkinan fitur itu tidak termasuk paket Anda atau role Anda tidak memiliki izinnya.</p>'
. '<p>Ganti kotak <strong>[Gambar: …]</strong> di panduan ini dengan tangkapan layar asli toko Anda lewat editor <strong>Guide Book</strong> di panel SaaS Admin.</p>';

/* ---------------------------------------------------- perakit konten per plan */

/**
 * Rakit HTML guide untuk sebuah plan berdasarkan urutan fitur yang logis.
 * Hanya fitur yang ada di $features yang dimasukkan.
 */
function buildGuide(string $planName, string $summary, array $features, array $F, string $DASH, string $KDS, string $CLOSING): string
{
    $has = fn(string $k) => in_array($k, $features, true);

    // Urutan tampil mengikuti alur kerja & sidebar.
    $order = [
        'pos', 'inventory', 'barcodes', 'stock-opnames', 'stock-transfers',
        'warehouses', 'suppliers', 'purchases', 'purchase-returns',
        'sale-returns', 'sales-tempo', 'expenses', 'customers', 'vouchers',
        'reports', 'settings', 'user-management',
    ];

    $html = intro($planName, $summary);
    $html .= $DASH; // dashboard selalu ada

    foreach ($order as $key) {
        if ($has($key) && isset($F[$key])) {
            $html .= $F[$key];
        }
        // Sisipkan KDS tepat setelah blok POS (khusus F&B/plan ber-POS)
        if ($key === 'pos' && $has('pos')) {
            $html .= $KDS;
        }
    }

    $html .= $CLOSING;
    return $html;
}

/* ------------------------------------------------------------------- eksekusi */

$plans = Plan::whereIn('id', [1, 2, 3])->get()->keyBy('id');

$summaries = [
    1 => 'Paket <strong>Free</strong> mencakup fitur inti untuk mulai berjualan: kasir, produk, pelanggan, laporan, dan pengaturan.',
    2 => 'Paket <strong>Cafe (F&B)</strong> lengkap untuk kafe/resto: kasir + dapur (KDS), pembelian &amp; retur, piutang, voucher, multi-fitur stok, dan lainnya.',
    3 => 'Paket <strong>Retail Pro</strong> mencakup <strong>seluruh fitur</strong> BuildyPOS, termasuk manajemen <strong>multi-gudang</strong>.',
];

foreach ([1, 2, 3] as $id) {
    $plan = $plans->get($id);
    if (!$plan) {
        echo "SKIP: plan $id tidak ditemukan\n";
        continue;
    }
    $features = is_array($plan->features) ? $plan->features : (json_decode($plan->features ?? '[]', true) ?: []);
    $html = buildGuide($plan->name, $summaries[$id] ?? '', $features, $F, $DASH, $KDS, $CLOSING);
    $plan->guide_book = $html;
    $plan->save();
    echo "OK: plan {$id} ({$plan->name}) -> " . strlen($html) . " bytes, " . count($features) . " fitur\n";
}

echo "Selesai.\n";
