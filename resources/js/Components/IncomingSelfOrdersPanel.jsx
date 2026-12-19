import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { QrCode, X, RefreshCw, CheckCircle2, XCircle, Clock } from 'lucide-react';

const formatRp = (val) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(val) || 0);

export default function IncomingSelfOrdersPanel({ enabled = false, onOrderAccepted = null }) {
    const [open, setOpen] = useState(false);
    const [orders, setOrders] = useState([]);
    const [pendingCount, setPendingCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [processingId, setProcessingId] = useState(null);

    const fetchOrders = useCallback(async () => {
        if (!enabled) return;
        setLoading(true);
        try {
            const { data } = await axios.get('/api/self-orders');
            setOrders(data.orders || []);
            setPendingCount(Number(data.pending_count || 0));
        } catch {
            // ignore polling errors
        } finally {
            setLoading(false);
        }
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return;
        fetchOrders();
        const timer = setInterval(fetchOrders, 10000);
        return () => clearInterval(timer);
    }, [enabled, fetchOrders]);

    if (!enabled) return null;

    const handleAccept = async (order) => {
        setProcessingId(order.id);
        try {
            const { data } = await axios.post(`/api/self-orders/${order.id}/accept`);
            toast.success(data.message || 'Pesanan diterima & dikirim ke KDS!');
            await fetchOrders();
            if (typeof onOrderAccepted === 'function') {
                onOrderAccepted(data);
            }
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
            await fetchOrders();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Gagal menolak pesanan.');
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setOpen(true);
                    fetchOrders();
                }}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition shrink-0 ${
                    pendingCount > 0
                        ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                        : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                }`}
                title="Pesanan Self-Order dari QR Menu"
            >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Order</span>
                {pendingCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-extrabold animate-pulse">
                        {pendingCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed inset-0 z-[120] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                                    <QrCode className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-extrabold text-slate-900 text-base">
                                        Incoming QR Self-Order
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        {pendingCount} pesanan menunggu konfirmasi kasir
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={fetchOrders}
                                    className="p-2 rounded-lg hover:bg-slate-200/70 text-slate-500"
                                    title="Refresh"
                                >
                                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="p-2 rounded-lg hover:bg-slate-200/70 text-slate-500"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-3 flex-1">
                            {orders.length === 0 ? (
                                <div className="py-12 text-center text-slate-400 text-sm">
                                    Belum ada pesanan masuk dari QR Menu dalam 24 jam terakhir.
                                </div>
                            ) : (
                                orders.map((order) => (
                                    <div
                                        key={order.id}
                                        className={`rounded-xl border p-4 space-y-2.5 ${
                                            order.status === 'pending'
                                                ? 'border-amber-300 bg-amber-50/40'
                                                : 'border-slate-200 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-extrabold text-sm text-slate-900">
                                                        {order.order_code}
                                                    </span>
                                                    {order.status === 'pending' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                            <Clock className="w-3 h-3" /> Menunggu
                                                        </span>
                                                    )}
                                                    {order.status === 'accepted' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                                            <CheckCircle2 className="w-3 h-3" /> Diterima
                                                        </span>
                                                    )}
                                                    {order.status === 'rejected' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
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
                                            <div className="font-extrabold text-sm text-blue-600">
                                                {formatRp(order.total)}
                                            </div>
                                        </div>

                                        <div className="bg-white/90 rounded-lg border border-slate-100 p-2.5 space-y-1 text-xs">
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
                                                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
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
                                                    className="flex-1 py-2 rounded-lg border border-red-200 bg-white text-red-600 text-xs font-bold hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Tolak
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={processingId === order.id}
                                                    onClick={() => handleAccept(order)}
                                                    className="flex-[2] py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                                                >
                                                    {processingId === order.id
                                                        ? 'Memproses...'
                                                        : 'Terima & Kirim ke KDS'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
