<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Plan;

$map = [
    "Dashboard dengan kartu statistik dan grafik" => "dashboard.png",
    "Tampilan utama POS Kasir" => "pos-main.png", 
    "Panel keranjang dengan diskon" => "pos-main.png",
    "Halaman Daftar Produk" => "products-list.png",
    "Antrian cetak barcode" => "barcodes.png",
    "Form penyesuaian stok" => "products-list.png",
    "Form Purchase Order baru" => "purchases-list.png",
    "Halaman Penjualan Tempo" => "sales-tempo.png",
    "Daftar pelanggan" => "customers.png",
    "Contoh laporan Laba/Rugi" => "reports-profit.png",
    "Tab Pengaturan Toko" => "settings.png",
];

$plans = Plan::all();
foreach ($plans as $plan) {
    if (!$plan->guide_book) continue;
    $html = $plan->guide_book;
    
    $dom = new DOMDocument();
    @$dom->loadHTML(mb_convert_encoding($html, "HTML-ENTITIES", "UTF-8"), LIBXML_NOERROR);
    $xpath = new DOMXPath($dom);
    
    $paragraphs = $xpath->query("//p[contains(., \"[Gambar:\")]");
    $replacements = [];
    
    foreach ($paragraphs as $p) {
        $text = $p->textContent;
        foreach ($map as $keyword => $file) {
            if (stripos($text, $keyword) !== false) {
                $figure = $dom->createElement("figure");
                $figure->setAttribute("style", "text-align:center;margin:1.2rem 0;");
                
                $img = $dom->createElement("img");
                $img->setAttribute("src", "/storage/guide/{$file}");
                $img->setAttribute("alt", $keyword);
                $img->setAttribute("style", "max-width:100%;border-radius:0.75rem;box-shadow:0 2px 12px rgba(0,0,0,0.08);");
                $img->setAttribute("loading", "lazy");
                
                $figcaption = $dom->createElement("figcaption", $keyword);
                $figcaption->setAttribute("style", "font-size:0.8rem;color:#64748b;margin-top:0.5rem;");
                
                $figure->appendChild($img);
                $figure->appendChild($figcaption);
                $replacements[] = [$p, $figure];
                break;
            }
        }
    }
    
    foreach ($replacements as [$old, $new]) {
        $old->parentNode->replaceChild($new, $old);
    }
    
    $updated = $dom->saveHTML();
    $updated = preg_replace('{^<!DOCTYPE[^>]+>}i', "", $updated);
    $updated = preg_replace('{</?html[^>]*>}i', "", $updated);
    $updated = preg_replace('{</?body[^>]*>}i', "", $updated);
    $updated = trim($updated);
    
    $plan->guide_book = $updated;
    $plan->save();
    echo "Updated: {$plan->name}\n";
}
echo "Done!\n";
