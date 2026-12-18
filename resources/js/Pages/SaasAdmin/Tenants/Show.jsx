import { useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { Modal } from "@/Components/UI";
import {
    ArrowLeft, ExternalLink, LogIn, Ban, CheckCircle, KeyRound, CalendarPlus,
    Users, Package, Warehouse, ShoppingBag, TrendingUp, ShieldCheck, Copy, Pencil
} from "lucide-react";
import { toast } from "sonner";

const fmtRp = (n) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n || 0));
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "Selamanya");

function QuotaBar({ label, used, limit }) {
    const hasLimit = limit && Number(limit) > 0;
    const pct = hasLimit ? Math.min(100, Math.round((used / Number(limit)) * 100)) : 0;
    return (
        <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">{label}</span>
                <span className="text-slate-900">
                    {used} / {hasLimit ? limit : "∞"}
                </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all ${pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-indigo-600"}`}
                    style={{ width: hasLimit ? `${pct}%` : "15%" }}
                />
            </div>
        </div>
    );
}

export default function TenantShow({ tenant, metrics, plans = [], auditLogs = [], centralDomain = "buildypos.store" }) {
    const { flash } = usePage().props;
    const [extendModal, setExtendModal] = useState(false);
    const [extendDays, setExtendDays] = useState(30);
    const [extendPlanId, setExtendPlanId] = useState(tenant.current_subscription?.plan_id || "");
    const [suspendModal, setSuspendModal] = useState(false);
    const [suspendReason, setSuspendReason] = useState("");

    const domain = tenant.domains?.[0]?.domain || tenant.id;
    const sub = tenant.current_subscription;
    const limits = sub?.plan?.limits || {};

    const handleExtend = (e) => {
        e.preventDefault();
        router.post(
            route("admin.tenants.extend", tenant.id),
            { days: extendDays, plan_id: extendPlanId || null },
            { onSuccess: () => setExtendModal(false) }
        );
    };

    const handleSuspend = (e) => {
        e.preventDefault();
        router.post(
            route("admin.tenants.toggle-status", tenant.id),
            { reason: suspendReason },
            { onSuccess: () => setSuspendModal(false) }
        );
    };

    return (
        <SaasAdminLayout>
            <Head title={`Tenant: ${tenant.name}`} />

            <div className="mb-6">
                <Link href={route("admin.tenants.index")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-3">
                    <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar Tenant
                </Link>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-2xl font-bold text-slate-900">{tenant.name}</h1>
                            {tenant.is_active ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">Aktif</span>
                            ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">Suspended</span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                                {sub?.plan?.name || "Tanpa Paket"}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
                            <a href={`https://${domain}.${centralDomain}`} target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1">
                                https://{domain}.{centralDomain} <ExternalLink className="w-3 h-3" />
                            </a>
                            <span>·</span>
                            <span>Owner: <strong className="text-slate-700">{tenant.email}</strong></span>
                            <span>·</span>
                            <span>Exp: <strong className="text-slate-700">{fmtDate(sub?.expires_at)}</strong></span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => router.post(route("admin.tenants.impersonate", tenant.id))}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
                        >
                            <LogIn className="w-4 h-4" /> Login as Owner
                        </button>
                        <button
                            onClick={() => setExtendModal(true)}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm"
                        >
                            <CalendarPlus className="w-4 h-4" /> Perpanjang / Ganti Paket
                        </button>
                        <button
                            onClick={() => {
                                if (confirm("Reset password owner ke password acak baru?")) {
                                    router.post(route("admin.tenants.reset-password", tenant.id));
                                }
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                            <KeyRound className="w-4 h-4" /> Reset Password
                        </button>
                        <button
                            onClick={() => (tenant.is_active ? setSuspendModal(true) : router.post(route("admin.tenants.toggle-status", tenant.id)))}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold ${
                                tenant.is_active
                                    ? "bg-rose-50 hover:bg-rose-100 text-rose-700"
                                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                            }`}
                        >
                            {tenant.is_active ? <><Ban className="w-4 h-4" /> Suspend</> : <><CheckCircle className="w-4 h-4" /> Aktifkan</>}
                        </button>
                        <Link
                            href={route("admin.tenants.edit", tenant.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                        >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                        </Link>
                    </div>
                </div>
            </div>

            {/* One-time Reset Password Banner */}
            {flash?.new_password && (
                <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold uppercase text-amber-800">Password Baru Owner (Tampil Sekali)</p>
                        <p className="text-lg font-mono font-bold text-slate-900 mt-0.5">{flash.new_password}</p>
                    </div>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(flash.new_password);
                            toast.success("Password disalin ke clipboard");
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold"
                    >
                        <Copy className="w-3.5 h-3.5" /> Salin
                    </button>
                </div>
            )}

            {/* Live Tenant DB Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                {[
                    { label: "Omzet Bulan Ini", val: fmtRp(metrics?.sales_month_revenue), icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
                    { label: "Transaksi Bulan Ini", val: metrics?.sales_month_count ?? 0, icon: ShoppingBag, color: "text-indigo-600 bg-indigo-50" },
                    { label: "Total Produk", val: metrics?.products_count ?? 0, icon: Package, color: "text-sky-600 bg-sky-50" },
                    { label: "Total User/Staf", val: metrics?.users_count ?? 0, icon: Users, color: "text-violet-600 bg-violet-50" },
                    { label: "Gudang / Outlet", val: metrics?.warehouses_count ?? 0, icon: Warehouse, color: "text-amber-600 bg-amber-50" },
                ].map((m) => {
                    const Icon = m.icon;
                    return (
                        <div key={m.label} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                            <div className={`w-9 h-9 rounded-xl ${m.color} flex items-center justify-center mb-3`}>
                                <Icon className="w-4 h-4" />
                            </div>
                            <p className="text-xs text-slate-500 font-medium">{m.label}</p>
                            <p className="text-lg font-bold text-slate-900 mt-0.5">{m.val}</p>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Quota Usage */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                    <div>
                        <h2 className="text-sm font-bold text-slate-900">Penggunaan vs Kuota Paket</h2>
                        <p className="text-xs text-slate-500">Status DB: <span className="font-semibold text-emerald-600">{metrics?.db_status}</span></p>
                    </div>
                    <QuotaBar label="Pengguna / Staf" used={metrics?.users_count ?? 0} limit={limits.max_users} />
                    <QuotaBar label="Produk" used={metrics?.products_count ?? 0} limit={limits.max_products} />
                    <QuotaBar label="Gudang / Cabang" used={metrics?.warehouses_count ?? 0} limit={limits.max_warehouses} />
                </div>

                {/* Invoice & Subscription History */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100">
                        <h2 className="text-sm font-bold text-slate-900">Riwayat Langganan & Invoice</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 uppercase">
                                <tr>
                                    <th className="py-3 px-5">Invoice</th>
                                    <th className="py-3 px-4">Nominal</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-5">Tanggal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {(tenant.invoices || []).length > 0 ? (
                                    tenant.invoices.map((inv) => (
                                        <tr key={inv.id}>
                                            <td className="py-3 px-5 font-mono font-semibold text-slate-800">{inv.invoice_number || `#${inv.id}`}</td>
                                            <td className="py-3 px-4 font-semibold text-slate-900">{fmtRp(inv.amount)}</td>
                                            <td className="py-3 px-4">
                                                <span className={`px-2 py-0.5 rounded-full font-semibold ${
                                                    inv.status === "paid" ? "bg-emerald-50 text-emerald-700" :
                                                    inv.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
                                                }`}>{inv.status}</span>
                                            </td>
                                            <td className="py-3 px-5 text-slate-500">{fmtDate(inv.paid_at || inv.created_at)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="py-8 text-center text-slate-400">Belum ada riwayat invoice.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Audit Logs for this Tenant */}
            <div className="mt-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-sm font-bold text-slate-900">Riwayat Aksi Admin pada Tenant Ini</h2>
                </div>
                <div className="divide-y divide-slate-100">
                    {auditLogs.length > 0 ? (
                        auditLogs.map((log) => (
                            <div key={log.id} className="px-6 py-3 flex items-center justify-between text-xs">
                                <div>
                                    <span className="font-mono px-1.5 py-0.5 bg-slate-100 rounded mr-2 text-slate-600">{log.action}</span>
                                    <span className="text-slate-700">{log.description}</span>
                                </div>
                                <span className="text-slate-400">{log.admin_name} · {new Date(log.created_at).toLocaleString("id-ID")}</span>
                            </div>
                        ))
                    ) : (
                        <div className="p-6 text-center text-xs text-slate-400">Belum ada log aktivitas untuk tenant ini.</div>
                    )}
                </div>
            </div>

            {/* Extend Modal */}
            <Modal show={extendModal} onClose={() => setExtendModal(false)} title="Perpanjang / Ganti Paket Tenant">
                <form onSubmit={handleExtend} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Paket Langganan</label>
                        <select
                            value={extendPlanId}
                            onChange={(e) => setExtendPlanId(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            {plans.map((p) => (
                                <option key={p.id} value={p.id}>{p.name} ({fmtRp(p.price_monthly)}/bln)</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tambah Durasi (Hari)</label>
                        <div className="flex gap-2 mb-2">
                            {[7, 30, 90, 365].map((d) => (
                                <button
                                    type="button"
                                    key={d}
                                    onClick={() => setExtendDays(d)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                        extendDays === d ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
                                    }`}
                                >
                                    +{d} Hari
                                </button>
                            ))}
                        </div>
                        <input
                            type="number"
                            min="1"
                            max="3650"
                            value={extendDays}
                            onChange={(e) => setExtendDays(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setExtendModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Batal</button>
                        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">Simpan Perpanjangan</button>
                    </div>
                </form>
            </Modal>

            {/* Suspend Modal */}
            <Modal show={suspendModal} onClose={() => setSuspendModal(false)} title={`Suspend ${tenant.name}`}>
                <form onSubmit={handleSuspend} className="space-y-4">
                    <textarea
                        rows={3}
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        placeholder="Alasan suspend (akan ditampilkan ke toko)..."
                        className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setSuspendModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Batal</button>
                        <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold">Suspend Toko</button>
                    </div>
                </form>
            </Modal>
        </SaasAdminLayout>
    );
}
