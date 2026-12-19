import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import QRCode from 'qrcode';
import axios from 'axios';
import { toast } from 'sonner';
import {
    QrCode,
    ExternalLink,
    Copy,
    Printer,
    Download,
    Plus,
    Trash2,
    CheckCircle2,
    XCircle,
    Clock,
    Palette,
    Settings,
    RefreshCw,
    Link2,
} from 'lucide-react';

const formatRp = (val) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(val) || 0);

const PRESET_COLORS = ['#0059D9', '#0F172A', '#059669', '#D97706', '#DC2626', '#7C3AED'];

export default function QrMenuIndex({
    settings,
    tables = [],
    recentOrders = [],
    publicMenuUrl,
    storeName,
    kedaimenu = {},
}) {
    const [activeTab, setActiveTab] = useState('qr'); // qr | orders | settings
    const [qrImages, setQrImages] = useState({});
    const [orders, setOrders] = useState(recentOrders);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [processingId, setProcessingId] = useState(null);
    const [newTableName, setNewTableName] = useState('');
    const [kmState, setKmState] = useState(kedaimenu || {});
    const [linkingKm, setLinkingKm] = useState(false);
    const [syncingKm, setSyncingKm] = useState(false);

    const handleLinkKedaimenu = async () => {
        setLinkingKm(true);
        try {
            const { data } = await axios.post(route('qr-menu.kedaimenu.link'));
            setKmState(data.kedaimenu || { linked: true });
            toast.success(data.message || 'Terhubung ke KEDAIMENU!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Gagal menghubungkan ke KEDAIMENU.');
        } finally {
            setLinkingKm(false);
        }
    };

    const handleSyncKedaimenu = async () => {
        setSyncingKm(true);
        try {
            const { data } = await axios.post(route('qr-menu.kedaimenu.sync'));
            setKmState((prev) => ({ ...prev, last_synced_at: data.last_synced_at }));
            toast.success(data.message || 'Katalog berhasil disinkronkan ke KEDAIMENU!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Gagal sinkronisasi ke KEDAIMENU.');
        } finally {
            setSyncingKm(false);
        }
    };

    const form = useForm({
        qr_menu_enabled: Boolean(settings?.qr_menu_enabled),
        qr_menu_online_order_enabled: Boolean(settings?.qr_menu_online_order_enabled),
        qr_menu_theme_color: settings?.qr_menu_theme_color || '#0059D9',
        qr_menu_slogan: settings?.qr_menu_slogan || '',
    });

    // Generate QR data URLs for general menu + each table
    useEffect(() => {
        let cancelled = false;
        const generateAll = async () => {
            const map = {};
            try {
                map.general = await QRCode.toDataURL(publicMenuUrl, {
                    width: 420,
                    margin: 2,
                    color: { dark: '#0A0E28', light: '#FFFFFF' },
                });
                for (const t of tables) {
                    const url = `${publicMenuUrl}?table=${t.id}`;
                    map[`table_${t.id}`] = await QRCode.toDataURL(url, {
                        width: 420,
                        margin: 2,
                        color: { dark: '#0A0E28', light: '#FFFFFF' },
                    });
                }
                if (!cancelled) setQrImages(map);
            } catch {
                // ignore
            }
        };
        generateAll();
        return () => {
            cancelled = true;
        };
    }, [publicMenuUrl, tables]);

    const refreshOrders = async () => {
        setLoadingOrders(true);
        try {
            const { data } = await axios.get('/api/self-orders');
            setOrders(data.orders || []);
        } catch {
            // ignore
        } finally {
            setLoadingOrders(false);
        }
    };

    useEffect(() => {
        const timer = setInterval(refreshOrders, 12000);
        return () => clearInterval(timer);
    }, []);

    const pendingCount = orders.filter((o) => o.status === 'pending').length;

    const handleSaveSettings = (e) => {
        e.preventDefault();
        form.post(route('qr-menu.settings'), {
            preserveScroll: true,
            onSuccess: () => toast.success('Pengaturan QR Menu disimpan!'),
            onError: () => toast.error('Gagal menyimpan pengaturan.'),
        });
    };

    const handleAddTable = (e) => {
        e.preventDefault();
        if (!newTableName.trim()) return;
        router.post(
            route('qr-menu.tables.store'),
            { name: newTableName.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewTableName('');
                    toast.success('Meja ditambahkan.');
                },
                onError: (errs) => toast.error(errs.name || 'Gagal menambah meja.'),
            }
        );
    };

    const handleDeleteTable = (table) => {
        if (!confirm(`Hapus ${table.name}?`)) return;
        router.delete(route('qr-menu.tables.destroy', table.id), {
            preserveScroll: true,
            onSuccess: () => toast.success('Meja dihapus.'),
        });
    };

    const handleCopy = (url) => {
        navigator.clipboard?.writeText(url);
        toast.success('Link disalin!');
    };

    const handleDownloadQr = (dataUrl, filename) => {
        if (!dataUrl) return;
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `${filename}.png`;
        a.click();
    };

    const handlePrintCard = (title, subtitle, dataUrl) => {
        if (!dataUrl) return;
        const win = window.open('', '_blank', 'width=420,height=560');
        if (!win) return;
        win.document.write(`
            <html>
                <head>
                    <title>Cetak QR - ${title}</title>
                    <style>
                        body { font-family: system-ui, -apple-system, sans-serif; text-align: center; padding: 28px; color: #0A0E28; }
                        .card { border: 2px solid #0A0E28; border-radius: 20px; padding: 24px; max-width: 300px; margin: 0 auto; }
                        h1 { font-size: 20px; margin: 0 0 4px; }
                        h2 { font-size: 16px; color: #0059D9; margin: 0 0 14px; }
                        img { width: 220px; height: 220px; }
                        p { font-size: 12px; color: #475569; margin: 12px 0 0; }
                    </style>
                </head>
                <body>
                    <div class="card">
                        <h1>${storeName}</h1>
                        <h2>${title}</h2>
                        <img src="${dataUrl}" />
                        <p>${subtitle}</p>
                    </div>
                    <script>window.onload = () => { window.print(); };</script>
                </body>
            </html>
        `);
        win.document.close();
    };

    const handleAccept = async (order) => {
        setProcessingId(order.id);
        try {
            const { data } = await axios.post(`/api/self-orders/${order.id}/accept`);
            toast.success(data.message || 'Pesanan diterima & masuk KDS!');
            await refreshOrders();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Gagal menerima pesanan.');
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (order) => {
        const reason = window.prompt('Alasan penolakan (opsional):', 'Stok sedang kosong');
        if (reason === null) return;
        setProcessingId(order.id);
        try {
            const { data } = await axios.post(`/api/self-orders/${order.id}/reject`, { reason });
            toast.success(data.message || 'Pesanan ditolak.');
            await refreshOrders();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Gagal menolak pesanan.');
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <AppLayout header="QR Menu & Self-Order">
            <Head title="QR Menu & Self-Order" />

            <div className="space-y-6">
                {/* Top Summary Bar */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                            <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-extrabold text-slate-900">QR Menu Digital & Self-Order</h2>
                            <p className="text-xs text-slate-500">
                                Link publik:{' '}
                                <a
                                    href={publicMenuUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-blue-600 font-semibold hover:underline"
                                >
                                    {publicMenuUrl}
                                </a>
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleCopy(publicMenuUrl)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <Copy className="w-3.5 h-3.5" /> Salin Link
                        </button>
                        <a
                            href={publicMenuUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                        >
                            <ExternalLink className="w-3.5 h-3.5" /> Buka Menu Publik
                        </a>
                    </div>
                </div>

                {/* Integrasi KEDAIMENU (1-arah BuildyPOS -> KEDAIMENU) */}
                <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link2 className="w-4 h-4 text-amber-400" />
                            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                                Integrasi KEDAIMENU (Storefront)
                            </span>
                            {kmState?.linked && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold">
                                    Terhubung
                                </span>
                            )}
                        </div>
                        {kmState?.linked ? (
                            <div className="text-xs text-slate-300 space-y-0.5">
                                <p>
                                    BuildyPOS aktif sebagai sumber kebenaran menu, harga, &amp; stok untuk{' '}
                                    <a
                                        href={kmState.public_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-amber-300 font-bold underline"
                                    >
                                        {kmState.public_url}
                                    </a>
                                    . Pesanan dari KEDAIMENU otomatis masuk ke POS &amp; KDS.
                                </p>
                                {kmState.last_synced_at && (
                                    <p className="text-[11px] text-slate-400">
                                        Sinkron terakhir: {kmState.last_synced_at}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-300 max-w-2xl">
                                Hubungkan toko ini ke <strong>KEDAIMENU</strong> dalam 1 klik. Kategori, produk, harga, dan ketersediaan stok akan otomatis tersinkron 1-arah dari BuildyPOS, dan pesanan pelanggan langsung masuk ke POS &amp; KDS.
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {kmState?.linked ? (
                            <button
                                type="button"
                                disabled={syncingKm}
                                onClick={handleSyncKedaimenu}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition disabled:opacity-60"
                            >
                                <RefreshCw className={`w-4 h-4 ${syncingKm ? 'animate-spin' : ''}`} />
                                {syncingKm ? 'Menyinkronkan...' : 'Sync ke KEDAIMENU'}
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={linkingKm}
                                onClick={handleLinkKedaimenu}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition disabled:opacity-60"
                            >
                                <Link2 className="w-4 h-4" />
                                {linkingKm ? 'Menghubungkan...' : 'Hubungkan ke KEDAIMENU'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-2 border-b border-slate-200">
                    <button
                        type="button"
                        onClick={() => setActiveTab('qr')}
                        className={`px-4 py-2.5 text-sm font-bold border-b-2 transition ${
                            activeTab === 'qr'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        Generator QR Meja ({tables.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className={`px-4 py-2.5 text-sm font-bold border-b-2 transition inline-flex items-center gap-2 ${
                            activeTab === 'orders'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        Self-Order Masuk
                        {pendingCount > 0 && (
                            <span className="px-2 py-0.5 text-[11px] rounded-full bg-red-600 text-white font-extrabold">
                                {pendingCount}
                            </span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className={`px-4 py-2.5 text-sm font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                            activeTab === 'settings'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <Settings className="w-4 h-4" /> Tema & Pengaturan
                    </button>
                </div>

                {/* TAB 1: QR Generator per Meja */}
                {activeTab === 'qr' && (
                    <div className="space-y-5">
                        {/* Add Table Form */}
                        <form
                            onSubmit={handleAddTable}
                            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                        >
                            <input
                                type="text"
                                value={newTableName}
                                onChange={(e) => setNewTableName(e.target.value)}
                                placeholder="Tambah meja baru (misal: Meja 01, VIP A, Outdoor 3)..."
                                className="flex-1 rounded-xl border-slate-200 text-sm"
                                required
                            />
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700"
                            >
                                <Plus className="w-4 h-4" /> Tambah Meja
                            </button>
                        </form>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {/* General Menu QR Card */}
                            <div className="bg-white rounded-2xl border-2 border-blue-100 p-5 flex flex-col items-center text-center">
                                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                                    QR Umum / Takeaway
                                </span>
                                <h3 className="font-extrabold text-slate-900 mt-2">Menu Utama Toko</h3>
                                {qrImages.general ? (
                                    <img
                                        src={qrImages.general}
                                        alt="QR Menu Umum"
                                        className="w-44 h-44 my-3 rounded-xl border border-slate-100"
                                    />
                                ) : (
                                    <div className="w-44 h-44 my-3 rounded-xl bg-slate-100 animate-pulse" />
                                )}
                                <div className="flex items-center gap-2 w-full mt-2">
                                    <button
                                        type="button"
                                        onClick={() => handleDownloadQr(qrImages.general, 'qr-menu-umum')}
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                    >
                                        <Download className="w-3.5 h-3.5" /> PNG
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handlePrintCard(
                                                'Menu Digital',
                                                'Scan QR ini untuk melihat menu & pesan langsung',
                                                qrImages.general
                                            )
                                        }
                                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                                    >
                                        <Printer className="w-3.5 h-3.5" /> Cetak
                                    </button>
                                </div>
                            </div>

                            {/* Per-Table QR Cards */}
                            {tables.map((table) => {
                                const img = qrImages[`table_${table.id}`];
                                const url = `${publicMenuUrl}?table=${table.id}`;
                                return (
                                    <div
                                        key={table.id}
                                        className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col items-center text-center relative"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteTable(table)}
                                            className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                                            title="Hapus meja"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                            QR Meja
                                        </span>
                                        <h3 className="font-extrabold text-slate-900 mt-2">{table.name}</h3>
                                        {img ? (
                                            <img
                                                src={img}
                                                alt={`QR ${table.name}`}
                                                className="w-44 h-44 my-3 rounded-xl border border-slate-100"
                                            />
                                        ) : (
                                            <div className="w-44 h-44 my-3 rounded-xl bg-slate-100 animate-pulse" />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(url)}
                                            className="text-[11px] text-blue-600 hover:underline mb-2 truncate max-w-full"
                                        >
                                            {url}
                                        </button>
                                        <div className="flex items-center gap-2 w-full">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDownloadQr(img, `qr-${table.name.toLowerCase().replace(/\s+/g, '-')}`)
                                                }
                                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                            >
                                                <Download className="w-3.5 h-3.5" /> PNG
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handlePrintCard(
                                                        table.name,
                                                        'Scan QR ini untuk pesan langsung dari meja Anda',
                                                        img
                                                    )
                                                }
                                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                                            >
                                                <Printer className="w-3.5 h-3.5" /> Cetak
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 2: Incoming Self-Orders */}
                {activeTab === 'orders' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-slate-500">
                                Pesanan yang diterima otomatis masuk ke <strong>Penjualan</strong> dan layar{' '}
                                <strong>Dapur (KDS)</strong>.
                            </p>
                            <button
                                type="button"
                                onClick={refreshOrders}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                        </div>

                        {orders.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
                                Belum ada pesanan self-order masuk.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {orders.map((order) => (
                                    <div
                                        key={order.id}
                                        className={`bg-white rounded-2xl border p-4 space-y-3 ${
                                            order.status === 'pending'
                                                ? 'border-amber-300 ring-2 ring-amber-100'
                                                : 'border-slate-200'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-extrabold text-slate-900 text-sm">
                                                        {order.order_code}
                                                    </span>
                                                    {order.status === 'pending' && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                            <Clock className="w-3 h-3" /> Baru
                                                        </span>
                                                    )}
                                                    {order.status === 'accepted' && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                                            <CheckCircle2 className="w-3 h-3" /> Diterima
                                                        </span>
                                                    )}
                                                    {order.status === 'rejected' && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                                            <XCircle className="w-3 h-3" /> Ditolak
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-slate-600 mt-0.5">
                                                    <strong>{order.customer_name}</strong>
                                                    {order.table?.name || order.table_name
                                                        ? ` · ${order.table?.name || order.table_name}`
                                                        : ' · Takeaway'}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-extrabold text-blue-600 text-sm">
                                                    {formatRp(order.total)}
                                                </div>
                                                {order.sale?.invoice_number && (
                                                    <div className="text-[11px] text-slate-400">
                                                        {order.sale.invoice_number}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
                                            {order.items?.map((item) => (
                                                <div key={item.id} className="flex justify-between gap-2">
                                                    <span>
                                                        <strong>{item.quantity}x</strong> {item.product_name}
                                                        {item.variant_name && ` (${item.variant_name})`}
                                                        {item.notes && (
                                                            <span className="text-amber-700 italic"> — {item.notes}</span>
                                                        )}
                                                    </span>
                                                    <span className="font-semibold shrink-0">
                                                        {formatRp(item.subtotal)}
                                                    </span>
                                                </div>
                                            ))}
                                            {order.notes && (
                                                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                                                    Catatan: {order.notes}
                                                </div>
                                            )}
                                        </div>

                                        {order.status === 'pending' && (
                                            <div className="flex items-center gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    disabled={processingId === order.id}
                                                    onClick={() => handleReject(order)}
                                                    className="flex-1 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Tolak
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={processingId === order.id}
                                                    onClick={() => handleAccept(order)}
                                                    className="flex-[2] py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                                                >
                                                    {processingId === order.id
                                                        ? 'Memproses...'
                                                        : 'Terima & Kirim ke KDS'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: Theme & Settings */}
                {activeTab === 'settings' && (
                    <form
                        onSubmit={handleSaveSettings}
                        className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-5"
                    >
                        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                                <div className="font-bold text-slate-900 text-sm">Aktifkan QR Menu Publik</div>
                                <div className="text-xs text-slate-500">
                                    Izinkan pelanggan membuka halaman /menu melalui QR Code.
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.qr_menu_enabled}
                                onChange={(e) => form.setData('qr_menu_enabled', e.target.checked)}
                                className="w-5 h-5 rounded text-blue-600"
                            />
                        </div>

                        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                                <div className="font-bold text-slate-900 text-sm">Aktifkan Self-Order Online</div>
                                <div className="text-xs text-slate-500">
                                    Jika dimatikan, halaman /menu hanya tampil sebagai katalog menu tanpa tombol pesan.
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={form.data.qr_menu_online_order_enabled}
                                onChange={(e) => form.setData('qr_menu_online_order_enabled', e.target.checked)}
                                className="w-5 h-5 rounded text-blue-600"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-900 mb-1.5">
                                Slogan Header Menu
                            </label>
                            <input
                                type="text"
                                value={form.data.qr_menu_slogan}
                                onChange={(e) => form.setData('qr_menu_slogan', e.target.value)}
                                placeholder="Scan, pesan langsung dari meja Anda"
                                className="w-full rounded-xl border-slate-200 text-sm"
                                maxLength={160}
                            />
                        </div>

                        <div>
                            <label className="flex items-center gap-1.5 text-sm font-bold text-slate-900 mb-2">
                                <Palette className="w-4 h-4" /> Warna Tema Menu
                            </label>
                            <div className="flex flex-wrap items-center gap-2.5">
                                {PRESET_COLORS.map((hex) => (
                                    <button
                                        key={hex}
                                        type="button"
                                        onClick={() => form.setData('qr_menu_theme_color', hex)}
                                        className={`w-9 h-9 rounded-xl border-2 transition ${
                                            form.data.qr_menu_theme_color === hex
                                                ? 'border-slate-900 scale-110'
                                                : 'border-transparent'
                                        }`}
                                        style={{ backgroundColor: hex }}
                                        title={hex}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={form.data.qr_menu_theme_color}
                                    onChange={(e) => form.setData('qr_menu_theme_color', e.target.value)}
                                    className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer"
                                />
                                <span className="text-xs font-mono text-slate-500">
                                    {form.data.qr_menu_theme_color}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                            >
                                {form.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
