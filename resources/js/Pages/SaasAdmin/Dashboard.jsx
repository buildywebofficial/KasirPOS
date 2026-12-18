import { Head, Link, router } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import {
    Store, TrendingUp, Clock, AlertTriangle, CheckCircle2,
    ArrowUpRight, ShieldCheck, Ticket, Plus, CreditCard, CalendarPlus
} from "lucide-react";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Tooltip,
    Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const fmtRp = (n) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n || 0));

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "Selamanya");

export default function Dashboard({ stats, charts, pendingSubscriptions = [], expiringSoon = [], recentLogs = [] }) {
    const revenueChartData = {
        labels: charts?.months || [],
        datasets: [
            {
                label: "Pendapatan (IDR)",
                data: charts?.revenue || [],
                backgroundColor: "rgba(79, 70, 229, 0.85)",
                borderRadius: 8,
                maxBarThickness: 36,
            },
        ],
    };

    const planColors = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];
    const planChartData = {
        labels: (charts?.plans || []).map((p) => p.name),
        datasets: [
            {
                data: (charts?.plans || []).map((p) => p.count),
                backgroundColor: planColors,
                borderWidth: 0,
            },
        ],
    };

    const kpis = [
        {
            label: "MRR (Est. Bulanan)",
            value: fmtRp(stats?.mrr),
            sub: `Bulan ini: ${fmtRp(stats?.monthlyRevenue)}`,
            icon: TrendingUp,
            accent: "from-indigo-500 to-violet-600",
        },
        {
            label: "Total Tenant",
            value: stats?.totalTenants ?? 0,
            sub: `${stats?.activeTenants ?? 0} aktif · ${stats?.suspendedTenants ?? 0} suspend`,
            icon: Store,
            accent: "from-sky-500 to-blue-600",
        },
        {
            label: "Menunggu Approval",
            value: stats?.pendingCount ?? 0,
            sub: "Langganan pending verifikasi",
            icon: Clock,
            accent: stats?.pendingCount > 0 ? "from-amber-500 to-orange-500" : "from-slate-500 to-slate-600",
        },
        {
            label: "Hampir Expired (≤7h)",
            value: stats?.expiringCount ?? 0,
            sub: `Total omzet: ${fmtRp(stats?.totalRevenue)}`,
            icon: AlertTriangle,
            accent: stats?.expiringCount > 0 ? "from-rose-500 to-red-600" : "from-emerald-500 to-teal-600",
        },
    ];

    return (
        <SaasAdminLayout>
            <Head title="SaaS Command Center" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SaaS Command Center</h1>
                    <p className="text-sm text-slate-500 mt-1">Ringkasan performa bisnis, langganan, dan kesehatan tenant BuildyPOS.</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    <Link
                        href={route("admin.coupons.index")}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold shadow-sm transition"
                    >
                        <Ticket className="w-4 h-4 text-indigo-600" />
                        Kupon ({stats?.activeCouponsCount ?? 0})
                    </Link>
                    <Link
                        href={route("admin.tenants.create")}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm shadow-indigo-600/20 transition"
                    >
                        <Plus className="w-4 h-4" />
                        Buat Tenant Baru
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
                {kpis.map((k) => {
                    const Icon = k.icon;
                    return (
                        <div key={k.label} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{k.label}</p>
                                    <p className="text-2xl font-bold text-slate-900 mt-2">{k.value}</p>
                                    <p className="text-xs text-slate-500 mt-1.5">{k.sub}</p>
                                </div>
                                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${k.accent} flex items-center justify-center text-white shadow-md`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Tren Pendapatan (6 Bulan Terakhir)</h2>
                            <p className="text-xs text-slate-500">Berdasarkan invoice berstatus lunas (paid)</p>
                        </div>
                    </div>
                    <div className="h-64">
                        <Bar
                            data={revenueChartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } },
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        grid: { color: "#f1f5f9" },
                                        ticks: { callback: (v) => "Rp " + Number(v).toLocaleString("id-ID") },
                                    },
                                    x: { grid: { display: false } },
                                },
                            }}
                        />
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col">
                    <h2 className="text-base font-bold text-slate-900 mb-1">Distribusi Paket Aktif</h2>
                    <p className="text-xs text-slate-500 mb-4">Sebaran tenant per tier langganan</p>
                    <div className="flex-1 flex items-center justify-center min-h-[220px]">
                        {(charts?.plans || []).some((p) => p.count > 0) ? (
                            <Doughnut
                                data={planChartData}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    cutout: "65%",
                                    plugins: { legend: { position: "bottom" } },
                                }}
                            />
                        ) : (
                            <p className="text-sm text-slate-400">Belum ada langganan aktif.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Actionable Widgets Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Pending Subscriptions */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-amber-500" />
                            <h2 className="text-sm font-bold text-slate-900">Langganan Menunggu Verifikasi</h2>
                        </div>
                        <Link href={route("admin.subscriptions.index")} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                            Lihat semua <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {pendingSubscriptions.length > 0 ? (
                            pendingSubscriptions.map((sub) => (
                                <div key={sub.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900">{sub.tenant?.name || sub.tenant_id}</p>
                                        <p className="text-xs text-slate-500">
                                            Paket <span className="font-semibold text-indigo-600">{sub.plan?.name}</span> · {sub.is_yearly ? "Tahunan" : "Bulanan"}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={route("admin.subscriptions.show", sub.id)}
                                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                                        >
                                            Detail
                                        </Link>
                                        <button
                                            onClick={() => router.post(route("admin.subscriptions.approve", sub.id))}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                        >
                                            Approve
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-slate-400">
                                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                                <p className="text-xs">Semua pembayaran sudah diverifikasi.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Expiring Soon */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-500" />
                            <h2 className="text-sm font-bold text-slate-900">Tenant Hampir Expired (≤ 7 Hari)</h2>
                        </div>
                        <Link href={route("admin.tenants.index", { status: "expiring" })} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                            Kelola <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {expiringSoon.length > 0 ? (
                            expiringSoon.map((sub) => (
                                <div key={sub.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                                    <div>
                                        <Link href={route("admin.tenants.show", sub.tenant_id)} className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                                            {sub.tenant?.name || sub.tenant_id}
                                        </Link>
                                        <p className="text-xs text-rose-600 font-medium">
                                            Berakhir {fmtDate(sub.expires_at)} · {sub.plan?.name}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => router.post(route("admin.tenants.extend", sub.tenant_id), { days: 30 })}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                                    >
                                        <CalendarPlus className="w-3.5 h-3.5" />
                                        +30 Hari
                                    </button>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-slate-400">
                                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                                <p className="text-xs">Tidak ada tenant yang expired dalam 7 hari ke depan.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Audit Logs */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-600" />
                        <h2 className="text-sm font-bold text-slate-900">Aktivitas Admin Terbaru</h2>
                    </div>
                    <Link href={route("admin.audit-logs.index")} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
                        Semua Audit Log <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
                <div className="divide-y divide-slate-100">
                    {recentLogs.length > 0 ? (
                        recentLogs.map((log) => (
                            <div key={log.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-mono shrink-0">
                                        {log.action}
                                    </span>
                                    <p className="text-slate-700 truncate">{log.description}</p>
                                </div>
                                <span className="text-xs text-slate-400 shrink-0">
                                    {log.admin_name} · {new Date(log.created_at).toLocaleString("id-ID")}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="p-6 text-center text-xs text-slate-400">Belum ada aktivitas tercatat.</div>
                    )}
                </div>
            </div>
        </SaasAdminLayout>
    );
}
