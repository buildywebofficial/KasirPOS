import { useState } from "react";
import { Head, Link } from "@inertiajs/react";
import {
    Sparkles, ShoppingBag, ChefHat, BarChart3, Warehouse, Bluetooth, ShieldCheck,
    Check, ArrowRight, Zap, Store
} from "lucide-react";

const fmtRp = (n) =>
    Number(n) === 0
        ? "Gratis"
        : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n));

const FEATURES = [
    { icon: ShoppingBag, title: "POS Kasir Super Cepat", desc: "Dukung dine-in, takeaway, varian & modifier F&B, hold transaksi, voucher, dan shift kasir." },
    { icon: ChefHat, title: "Kitchen Display (KDS)", desc: "Pesanan dari kasir langsung tampil real-time di layar dapur agar antrean rapi tanpa kertas." },
    { icon: Bluetooth, title: "Cetak Struk Bluetooth", desc: "Koneksi langsung ke printer thermal ESC/POS via Web Bluetooth tanpa install driver ribet." },
    { icon: Warehouse, title: "Multi-Gudang & Stok", desc: "Kelola stok lintas cabang, transfer barang, stock opname, dan riwayat mutasi otomatis." },
    { icon: BarChart3, title: "Laporan Laba/Rugi Instan", desc: "Pantau omzet harian, penjualan per item, piutang tempo, biaya kasbon, dan P&L real-time." },
    { icon: ShieldCheck, title: "Multi-Tenant Terisolasi", desc: "Setiap bisnis mendapat subdomain khusus dan database terpisah yang aman & cepat." },
];

export default function Welcome({ plans = [], tenantsCount = 0, centralDomain = "buildypos.store" }) {
    const [yearly, setYearly] = useState(false);

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
            <Head title="BuildyPOS — Platform Kasir Cloud & SaaS POS Modern" />

            {/* Navbar */}
            <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-lg border-b border-slate-800/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-lg tracking-tight text-white">BuildyPOS</span>
                    </div>

                    <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
                        <a href="#fitur" className="hover:text-white transition">Fitur</a>
                        <a href="#harga" className="hover:text-white transition">Harga</a>
                        <a href={`https://download.${centralDomain}`} className="hover:text-white transition">Download App</a>
                    </nav>

                    <div className="flex items-center gap-3">
                        <Link
                            href={route("tenant.register.create")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition"
                        >
                            Daftar Gratis <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="relative overflow-hidden pt-20 pb-24 sm:pt-28 sm:pb-32">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-slate-950 to-slate-950 pointer-events-none" />
                <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-6">
                        <Zap className="w-3.5 h-3.5" />
                        Platform SaaS POS All-in-One untuk F&amp;B dan Retail
                    </div>

                    <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
                        Kelola Kasir, Dapur &amp; Stok{" "}
                        <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
                            dalam Satu Platform Cloud
                        </span>
                    </h1>

                    <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
                        Bangun bisnis kafe, restoran, atau toko retail lebih modern dengan subdomain khusus, kasir cepat, KDS dapur, cetak struk Bluetooth, dan laporan laba/rugi otomatis.
                    </p>

                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            href={route("tenant.register.create")}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base shadow-xl shadow-indigo-600/30 transition"
                        >
                            Buat Toko Sekarang — Gratis
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <a
                            href="#harga"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-base transition"
                        >
                            Lihat Paket Harga
                        </a>
                    </div>

                    <div className="mt-14 grid grid-cols-3 max-w-lg mx-auto gap-6 pt-8 border-t border-slate-800/80">
                        <div>
                            <p className="text-2xl font-bold text-white">{Math.max(tenantsCount, 1)}+</p>
                            <p className="text-xs text-slate-400 mt-0.5">Toko Aktif</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">99.9%</p>
                            <p className="text-xs text-slate-400 mt-0.5">Cloud Uptime</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">&lt; 1 Mnt</p>
                            <p className="text-xs text-slate-400 mt-0.5">Setup Toko Baru</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section id="fitur" className="py-20 bg-slate-900/40 border-y border-slate-800/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-2xl mx-auto mb-14">
                        <h2 className="text-3xl font-bold text-white">Semua yang Bisnis Anda Butuhkan</h2>
                        <p className="text-slate-400 mt-3 text-sm sm:text-base">Dirancang khusus untuk operasional cepat harian tanpa mengorbankan akurasi pembukuan.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {FEATURES.map((f) => {
                            const Icon = f.icon;
                            return (
                                <div key={f.title} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition">
                                    <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
                                    <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Pricing */}
            <section id="harga" className="py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-2xl mx-auto mb-12">
                        <h2 className="text-3xl font-bold text-white">Paket Harga Transparan</h2>
                        <p className="text-slate-400 mt-3 text-sm sm:text-base">Mulai gratis, upgrade kapan saja seiring pertumbuhan outlet Anda.</p>

                        <div className="mt-6 inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
                            <button
                                onClick={() => setYearly(false)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${!yearly ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}
                            >
                                Bulanan
                            </button>
                            <button
                                onClick={() => setYearly(true)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${yearly ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"}`}
                            >
                                Tahunan (Lebih Hemat)
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                        {plans.map((plan, idx) => {
                            const price = yearly && Number(plan.price_yearly) > 0 ? plan.price_yearly : plan.price_monthly;
                            const featured = idx === 1;
                            return (
                                <div
                                    key={plan.id}
                                    className={`rounded-3xl p-7 flex flex-col justify-between border ${
                                        featured
                                            ? "bg-gradient-to-b from-indigo-950/90 to-slate-900 border-indigo-500 shadow-2xl shadow-indigo-500/20"
                                            : "bg-slate-900/70 border-slate-800"
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                                            {featured && (
                                                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold">Populer</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400 min-h-[32px]">{plan.description || "Cocok untuk operasional bisnis Anda."}</p>
                                        <div className="mt-6 mb-6">
                                            <span className="text-3xl font-extrabold text-white">{fmtRp(price)}</span>
                                            {Number(price) > 0 && (
                                                <span className="text-xs text-slate-400 ml-1">/ {yearly ? "tahun" : "bulan"}</span>
                                            )}
                                        </div>
                                        <ul className="space-y-2.5 text-sm text-slate-300 mb-8">
                                            {(plan.features || []).map((f) => (
                                                <li key={f} className="flex items-center gap-2.5">
                                                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    <span className="capitalize">{String(f).replace(/[-_]/g, " ")}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <Link
                                        href={route("tenant.register.create")}
                                        className={`w-full py-3 rounded-xl text-center text-sm font-semibold transition ${
                                            featured
                                                ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25"
                                                : "bg-slate-800 hover:bg-slate-700 text-white"
                                        }`}
                                    >
                                        Mulai dengan {plan.name}
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-800/80 py-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-2 text-slate-300 font-semibold">
                        <Store className="w-4 h-4 text-indigo-400" />
                        BuildyPOS © {new Date().getFullYear()} — Cloud POS Multi-Tenant
                    </div>
                    <div className="flex items-center gap-5">
                        <Link href={route("tenant.register.create")} className="hover:text-white">Daftar Toko</Link>
                        <a href={`https://download.${centralDomain}`} className="hover:text-white">Download</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
