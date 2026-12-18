import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { Modal } from "@/Components/UI";
import {
    Plus, Search, Store, ExternalLink, Eye, LogIn, Ban, CheckCircle, Pencil, Trash2
} from "lucide-react";

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "Selamanya");

export default function TenantsIndex({ tenants, plans = [], counts = {}, filters = {}, centralDomain = "buildypos.store" }) {
    const [search, setSearch] = useState(filters.search || "");
    const [status, setStatus] = useState(filters.status || "all");
    const [planId, setPlanId] = useState(filters.plan_id || "all");
    const [suspendTarget, setSuspendTarget] = useState(null);
    const [suspendReason, setSuspendReason] = useState("");

    const applyFilter = (overrides = {}) => {
        router.get(
            route("admin.tenants.index"),
            { search, status, plan_id: planId, ...overrides },
            { preserveState: true, replace: true }
        );
    };

    const handleToggleSuspend = (tenant) => {
        if (tenant.is_active) {
            setSuspendTarget(tenant);
            setSuspendReason("");
        } else {
            router.post(route("admin.tenants.toggle-status", tenant.id));
        }
    };

    const confirmSuspend = (e) => {
        e.preventDefault();
        if (!suspendTarget) return;
        router.post(
            route("admin.tenants.toggle-status", suspendTarget.id),
            { reason: suspendReason },
            { onSuccess: () => setSuspendTarget(null) }
        );
    };

    const statusTabs = [
        { id: "all", label: "Semua", count: counts.all ?? 0 },
        { id: "active", label: "Aktif", count: counts.active ?? 0 },
        { id: "suspended", label: "Suspended", count: counts.suspended ?? 0 },
        { id: "expiring", label: "Hampir Expired", count: counts.expiring ?? 0 },
    ];

    return (
        <SaasAdminLayout>
            <Head title="Manajemen Tenant" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Manajemen Tenant</h1>
                    <p className="text-sm text-slate-500 mt-1">Kelola seluruh toko, paket langganan, akses impersonate, dan status suspend.</p>
                </div>
                <Link
                    href={route("admin.tenants.create")}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
                >
                    <Plus className="w-4 h-4" />
                    Tambah Tenant
                </Link>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 shadow-sm space-y-4">
                <div className="flex flex-wrap gap-2">
                    {statusTabs.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => {
                                setStatus(t.id);
                                applyFilter({ status: t.id });
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-2 ${
                                status === t.id
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            {t.label}
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${status === t.id ? "bg-white/20 text-white" : "bg-white text-slate-700"}`}>
                                {t.count}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter();
                        }}
                        className="relative flex-1"
                    >
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama toko, subdomain, atau email owner..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </form>

                    <select
                        value={planId}
                        onChange={(e) => {
                            setPlanId(e.target.value);
                            applyFilter({ plan_id: e.target.value });
                        }}
                        className="rounded-xl border border-slate-200 text-sm px-3.5 py-2 bg-white text-slate-700"
                    >
                        <option value="all">Semua Paket</option>
                        {plans.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>

                    <button
                        onClick={() => applyFilter()}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
                    >
                        Cari
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                <th className="py-3.5 px-5">Toko & Subdomain</th>
                                <th className="py-3.5 px-4">Paket & Masa Aktif</th>
                                <th className="py-3.5 px-4">Status</th>
                                <th className="py-3.5 px-5 text-right">Aksi Cepat</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {(tenants?.data || []).length > 0 ? (
                                tenants.data.map((tenant) => {
                                    const sub = tenant.current_subscription;
                                    const domain = tenant.domains?.[0]?.domain || tenant.id;
                                    return (
                                        <tr key={tenant.id} className="hover:bg-slate-50/70 transition">
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                                        <Store className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <Link href={route("admin.tenants.show", tenant.id)} className="font-bold text-slate-900 hover:text-indigo-600">
                                                            {tenant.name}
                                                        </Link>
                                                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                                            <a
                                                                href={`https://${domain}.${centralDomain}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-indigo-600 hover:underline inline-flex items-center gap-1"
                                                            >
                                                                {domain}.{centralDomain}
                                                                <ExternalLink className="w-3 h-3" />
                                                            </a>
                                                            <span>·</span>
                                                            <span>{tenant.email}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                                                    {sub?.plan?.name || "Belum ada paket"}
                                                </span>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    Exp: <span className="font-medium text-slate-700">{fmtDate(sub?.expires_at)}</span>
                                                </p>
                                            </td>
                                            <td className="py-4 px-4">
                                                {tenant.is_active ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        Aktif
                                                    </span>
                                                ) : (
                                                    <div>
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                            Suspended
                                                        </span>
                                                        {tenant.suspend_reason && (
                                                            <p className="text-[11px] text-rose-500 mt-0.5 max-w-[180px] truncate">{tenant.suspend_reason}</p>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4 px-5">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link
                                                        href={route("admin.tenants.show", tenant.id)}
                                                        title="Detail 360°"
                                                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        onClick={() => router.post(route("admin.tenants.impersonate", tenant.id))}
                                                        title="Login sebagai Owner (Impersonate)"
                                                        className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
                                                    >
                                                        <LogIn className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleToggleSuspend(tenant)}
                                                        title={tenant.is_active ? "Suspend Toko" : "Aktifkan Kembali"}
                                                        className={`p-2 rounded-lg transition ${
                                                            tenant.is_active
                                                                ? "text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                                                                : "text-emerald-600 hover:bg-emerald-50"
                                                        }`}
                                                    >
                                                        {tenant.is_active ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                                    </button>
                                                    <Link
                                                        href={route("admin.tenants.edit", tenant.id)}
                                                        title="Edit"
                                                        className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        onClick={() => {
                                                            if (confirm(`Hapus permanen tenant ${tenant.name}? Semua datanya akan hilang!`)) {
                                                                router.delete(route("admin.tenants.destroy", tenant.id));
                                                            }
                                                        }}
                                                        title="Hapus"
                                                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="4" className="py-12 text-center text-slate-400 text-sm">
                                        Tidak ada tenant yang sesuai filter.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {tenants?.links?.length > 3 && (
                    <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap gap-1 justify-end">
                        {tenants.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || "#"}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                    link.active
                                        ? "bg-indigo-600 text-white"
                                        : link.url
                                            ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                            : "text-slate-300 pointer-events-none"
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Suspend Reason Modal */}
            <Modal show={!!suspendTarget} onClose={() => setSuspendTarget(null)} title={`Suspend ${suspendTarget?.name || ""}`}>
                <form onSubmit={confirmSuspend} className="space-y-4">
                    <p className="text-sm text-slate-600">
                        Toko ini akan langsung diblokir sementara dengan halaman pemberitahuan suspend. Masukkan alasan suspend (opsional):
                    </p>
                    <textarea
                        rows={3}
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        placeholder="Contoh: Masa langganan habis / menunggu konfirmasi pembayaran."
                        className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                    />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setSuspendTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">
                            Batal
                        </button>
                        <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold">
                            Suspend Sekarang
                        </button>
                    </div>
                </form>
            </Modal>
        </SaasAdminLayout>
    );
}
