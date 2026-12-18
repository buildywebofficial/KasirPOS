import { useState, useRef, useEffect } from "react";
import { Link, usePage, router } from "@inertiajs/react";
import { Toaster, toast } from "sonner";
import {
    LayoutDashboard, Store, CreditCard, Layers, Ticket, Sliders,
    Megaphone, ShieldCheck, History, Settings, Bell, LogOut, Menu, X, Sparkles, ExternalLink
} from "lucide-react";

const NAV_GROUPS = [
    {
        title: "Utama",
        items: [
            { label: "Dashboard", route: "admin.dashboard", match: "admin.dashboard", icon: LayoutDashboard },
            { label: "Manajemen Tenant", route: "admin.tenants.index", match: "admin.tenants.*", icon: Store },
        ],
    },
    {
        title: "Billing & Paket",
        items: [
            { label: "Langganan & Invoice", route: "admin.subscriptions.index", match: "admin.subscriptions.*", icon: CreditCard, badgeKey: "pending" },
            { label: "Paket & Harga", route: "admin.plans.index", match: "admin.plans.*", icon: Layers },
            { label: "Kupon & Promo", route: "admin.coupons.index", match: "admin.coupons.*", icon: Ticket },
        ],
    },
    {
        title: "Operasional & Sistem",
        items: [
            { label: "Feature Flags", route: "admin.features.index", match: "admin.features.*", icon: Sliders },
            { label: "Broadcast Pesan", route: "admin.broadcast.index", match: "admin.broadcast.*", icon: Megaphone },
            { label: "Audit Log", route: "admin.audit-logs.index", match: "admin.audit-logs.*", icon: ShieldCheck },
            { label: "Changelog", route: "admin.changelog.index", match: "admin.changelog.*", icon: History },
            { label: "Pengaturan SaaS", route: "admin.settings.index", match: "admin.settings.*", icon: Settings },
        ],
    },
];

export default function SaasAdminLayout({ children }) {
    const { auth, flash } = usePage().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const notifRef = useRef(null);

    const pendingCount = auth?.user?.pending_subscriptions_count || 0;
    const unreadNotifications = auth?.user?.unread_notifications || [];

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!notifOpen) return;
        const onDown = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [notifOpen]);

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-slate-950 text-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
                <Link href={route("admin.dashboard")} className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <span className="font-bold text-white tracking-tight text-base block leading-none">BuildyPOS</span>
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">SaaS Control</span>
                    </div>
                </Link>
                <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg">
                    <X className="w-5 h-5" />
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
                {NAV_GROUPS.map((group) => (
                    <div key={group.title}>
                        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            {group.title}
                        </p>
                        <div className="space-y-1">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = route().current(item.match);
                                return (
                                    <Link
                                        key={item.route}
                                        href={route(item.route)}
                                        onClick={() => setSidebarOpen(false)}
                                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                                            active
                                                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                                                : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                                        }`}
                                    >
                                        <span className="flex items-center gap-3">
                                            <Icon className={`w-4 h-4 ${active ? "text-white" : "text-slate-400"}`} />
                                            {item.label}
                                        </span>
                                        {item.badgeKey === "pending" && pendingCount > 0 && (
                                            <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                                                active ? "bg-white text-indigo-700" : "bg-amber-500/20 text-amber-400"
                                            }`}>
                                                {pendingCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="p-4 border-t border-slate-800/80">
                <a
                    href="https://buildypos.store"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition"
                >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Lihat Landing Page
                </a>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 flex">
            <Toaster position="top-right" richColors />

            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
                <SidebarContent />
            </aside>

            {/* Mobile Sidebar */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
                    <div className="relative w-64 max-w-[80vw] h-full z-10">
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-xs font-semibold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            System Online
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Notifications */}
                        <div className="relative" ref={notifRef}>
                            <button
                                onClick={() => setNotifOpen(!notifOpen)}
                                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                            >
                                <Bell className="w-5 h-5" />
                                {unreadNotifications.length > 0 && (
                                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                                )}
                            </button>

                            {notifOpen && (
                                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200/80 z-50 overflow-hidden">
                                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                                        <h3 className="text-sm font-bold text-slate-900">Notifikasi Admin</h3>
                                        {unreadNotifications.length > 0 && (
                                            <button
                                                onClick={() => {
                                                    router.post(route("admin.notifications.read-all"));
                                                    setNotifOpen(false);
                                                }}
                                                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                                            >
                                                Tandai semua dibaca
                                            </button>
                                        )}
                                    </div>
                                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                                        {unreadNotifications.length > 0 ? (
                                            unreadNotifications.map((notif) => (
                                                <div key={notif.id} className="p-4 hover:bg-slate-50 transition flex gap-3">
                                                    <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                                        <CreditCard className="w-4 h-4" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-semibold text-slate-900">{notif.data?.title || "Notifikasi"}</p>
                                                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{notif.data?.message}</p>
                                                        <button
                                                            onClick={() => router.post(route("admin.notifications.read", notif.id))}
                                                            className="text-[11px] font-semibold text-indigo-600 hover:underline mt-1.5"
                                                        >
                                                            Tandai dibaca
                                                        </button>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-8 text-center text-slate-400">
                                                <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                                                <p className="text-xs">Semua notifikasi sudah dibaca.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="h-6 w-px bg-slate-200" />

                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                                {(auth?.user?.name || "A").charAt(0).toUpperCase()}
                            </div>
                            <span className="hidden sm:inline text-sm font-semibold text-slate-700">
                                {auth?.user?.name || "Admin"}
                            </span>
                            <Link
                                href={route("admin.logout")}
                                method="post"
                                as="button"
                                title="Keluar"
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            >
                                <LogOut className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
