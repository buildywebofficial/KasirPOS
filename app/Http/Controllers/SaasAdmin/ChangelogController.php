<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class ChangelogController extends Controller
{
    public function index()
    {
        return Inertia::render('SaasAdmin/Changelog/Index', [
            'changelogs' => self::getChangelogs(),
        ]);
    }

    public static function getChangelogs(): array
    {
        return [
            [
                'version' => 'v1.0.1',
                'date' => '2026-08-09',
                'title' => 'Bug Fixes & Mobile Improvements',
                'sections' => [
                    [
                        'label' => 'Critical Bug Fixes',
                        'icon' => 'Shield',
                        'items' => [
                            'Fix race condition stok — transaksi bersamaan tidak bisa lagi menyebabkan stok negatif.',
                            'Fix nomor invoice/PO/retur duplikat — generate nomor sekarang atomic dengan row-level lock.',
                            'Fix hapus penjualan — restore stok & delete sekarang dalam satu transaksi atomik.',
                        ],
                    ],
                    [
                        'label' => 'Improvements',
                        'icon' => 'Wrench',
                        'items' => [
                            'Shift lebih stabil — buka/tutup shift pakai lock, tidak bisa double-open.',
                            'Perhitungan expected cash saat tutup shift sudah exclude transaksi cancelled.',
                            'Voucher sekarang di-enforce batas max_uses — tidak bisa ditembus lagi.',
                            'Validasi harga jual di server-side — harga negatif di-block.',
                        ],
                    ],
                    [
                        'label' => 'Mobile Experience',
                        'icon' => 'Smartphone',
                        'items' => [
                            '16 halaman data index + 6 halaman detail sekarang menggunakan tampilan card di mobile.',
                            'Halaman yang di-update: Users, SalesTempo, Billing, dan semua halaman Show/Detail.',
                            'Notifikasi — fix bug notifikasi yang muncul lagi setelah direload.',
                        ],
                    ],
                ],
            ],
            [
                'version' => 'v1.0.0',
                'date' => '2026-08-01',
                'title' => 'Initial Release',
                'sections' => [
                    [
                        'label' => 'Initial Release',
                        'icon' => 'Rocket',
                        'items' => [
                            'Multi-tenant SaaS POS dengan stancl/tenancy.',
                            'Manajemen produk, stok, kategori, barcode, varian.',
                            'Point of Sale (POS) dengan dukungan unlimited stock.',
                            'Pembelian, retur penjualan, retur pembelian.',
                            'Transfer stok antar gudang, stok opname, mutasi stok.',
                            'Penjualan tempo (piutang) dengan cicilan.',
                            'Voucher & diskon.',
                            'KDS (Kitchen Display System).',
                            'Laporan: penjualan, pembelian, profit/loss, piutang.',
                            'Manajemen user & role berbasis permission.',
                            'Billing & subscription dengan Midtrans.',
                            'Shift kasir dengan perhitungan kas.',
                            'Pengeluaran / kasbon.',
                        ],
                    ],
                ],
            ],
        ];
    }
}
