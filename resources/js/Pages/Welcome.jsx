import { useState } from "react";
import { Head, Link } from "@inertiajs/react";
import {
    ShoppingBag, ChefHat, BarChart3, Warehouse, Bluetooth, ShieldCheck,
    Check, ArrowRight, Zap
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
    const [previewTab, setPreviewTab] = useState("pos");

    return (
        <div className="min-h-screen bg-white text-[#0A0E28] selection:bg-[#0059D9] selection:text-white">
            <Head title="BuildyPOS — Smart POS for Smart Business" />

            {/* Navbar */}
            <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-lg border-b border-slate-200/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <img
                            src="/images/logo.png"
                            alt="BuildyPOS — Smart POS for Smart Business"
                            className="h-9 sm:h-11 w-auto object-contain"
                        />
                    </Link>

                    <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#0A0E28]/75">
                        <a href="#fitur" className="hover:text-[#0059D9] transition">Fitur</a>
                        <a href="#tampilan" className="hover:text-[#0059D9] transition">Tampilan</a>
                        <a href="#harga" className="hover:text-[#0059D9] transition">Harga</a>
                        <a href={`https://download.${centralDomain}`} className="hover:text-[#0059D9] transition">Download App</a>
                    </nav>

                    <div className="flex items-center gap-3">
                        <Link
                            href={route("tenant.register.create")}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] text-white text-sm font-semibold shadow-md shadow-[#0059D9]/25 transition"
                        >
                            Daftar Gratis <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="bg-brand-hero relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFF8DB] border border-[#FCC800]/60 text-[#0A0E28] text-xs font-bold mb-6 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-[#FCC800]" />
                        Smart POS for Smart Business · Cloud Multi-Tenant
                    </div>

                    <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#0A0E28] leading-[1.1] max-w-4xl mx-auto">
                        Kelola Kasir, Dapur &amp; Stok{" "}
                        <span className="text-[#0059D9]">dalam Satu Platform Pintar</span>
                    </h1>

                    <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                        Solusi kasir cloud modern untuk kafe, restoran, dan toko retail. Dapatkan subdomain khusus, POS super cepat, KDS dapur, cetak struk Bluetooth, dan laporan laba/rugi otomatis.
                    </p>

                    <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                        <Link
                            href={route("tenant.register.create")}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#0059D9] hover:bg-[#0648B7] text-white font-bold text-base shadow-xl shadow-[#0059D9]/25 transition"
                        >
                            Buat Toko Sekarang — Gratis
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <a
                            href="#harga"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white hover:bg-[#F6F9FE] border-2 border-[#0A0E28]/15 text-[#0A0E28] font-bold text-base transition"
                        >
                            Lihat Paket Harga
                        </a>
                    </div>

                    {/* Trust Metrics */}
                    <div className="mt-12 grid grid-cols-3 max-w-xl mx-auto gap-4 sm:gap-8 py-6 px-6 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm">
                        <div>
                            <p className="text-2xl sm:text-3xl font-extrabold text-[#0059D9]">{Math.max(tenantsCount, 1)}+</p>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">Toko Aktif</p>
                        </div>
                        <div className="border-x border-slate-200/80">
                            <p className="text-2xl sm:text-3xl font-extrabold text-[#0A0E28]">99.9%</p>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">Cloud Uptime</p>
                        </div>
                        <div>
                            <p className="text-2xl sm:text-3xl font-extrabold text-[#0A0E28]">&lt; 1 Mnt</p>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">Setup Toko Baru</p>
                        </div>
                    </div>

                    {/* Product Preview Showcase */}
                    <div id="tampilan" className="mt-14 max-w-5xl mx-auto">
                        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#F6F9FE] border border-slate-200 mb-5">
                            <button
                                onClick={() => setPreviewTab("pos")}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                                    previewTab === "pos"
                                        ? "bg-[#0A0E28] text-white shadow-sm"
                                        : "text-slate-600 hover:text-[#0A0E28]"
                                }`}
                            >
                                Layar POS Kasir
                            </button>
                            <button
                                onClick={() => setPreviewTab("dashboard")}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                                    previewTab === "dashboard"
                                        ? "bg-[#0A0E28] text-white shadow-sm"
                                        : "text-slate-600 hover:text-[#0A0E28]"
                                }`}
                            >
                                Dashboard &amp; Analitik
                            </button>
                        </div>

                        <div className="rounded-3xl bg-[#0A0E28] p-2.5 sm:p-3.5 shadow-2xl shadow-[#0A0E28]/20 border border-[#0A0E28]">
                            <div className="flex items-center gap-2 px-3 pb-2.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                                <span className="w-2.5 h-2.5 rounded-full bg-[#FCC800]" />
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                                <span className="ml-2 text-[11px] font-mono text-slate-400">
                                    tokoanda.{centralDomain}/{previewTab === "pos" ? "pos" : "dashboard"}
                                </span>
                            </div>
                            <div className="rounded-2xl overflow-hidden bg-white">
                                <img
                                    src={previewTab === "pos" ? "/storage/guide/pos-main.png" : "/storage/guide/dashboard.png"}
                                    alt={previewTab === "pos" ? "Tampilan POS Kasir BuildyPOS" : "Tampilan Dashboard BuildyPOS"}
                                    className="w-full h-auto object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section id="fitur" className="py-20 bg-[#F6F9FE] border-y border-slate-200/70">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-2xl mx-auto mb-14">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF3FF] text-[#0059D9] text-xs font-bold mb-3">
                            <Zap className="w-3.5 h-3.5" /> Fitur Lengkap
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0A0E28]">
                            Semua yang Bisnis Anda Butuhkan
                        </h2>
                        <p className="text-slate-600 mt-3 text-sm sm:text-base">
                            Dirancang khusus untuk operasional cepat harian tanpa mengorbankan akurasi pembukuan.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {FEATURES.map((f) => {
                            const Icon = f.icon;
                            return (
                                <div
                                    key={f.title}
                                    className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-lg hover:border-[#0059D9]/50 transition group"
                                >
                                    <div className="w-12 h-12 rounded-2xl bg-[#EBF3FF] text-[#0059D9] group-hover:bg-[#0059D9] group-hover:text-white flex items-center justify-center mb-4 transition">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-base font-bold text-[#0A0E28] mb-2">{f.title}</h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Pricing */}
            <section id="harga" className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-2xl mx-auto mb-12">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF8DB] border border-[#FCC800]/60 text-[#0A0E28] text-xs font-bold mb-3">
                            Harga Transparan
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0A0E28]">
                            Pilih Paket Sesuai Skala Bisnis
                        </h2>
                        <p className="text-slate-600 mt-3 text-sm sm:text-base">
                            Mulai gratis, upgrade kapan saja seiring pertumbuhan outlet Anda.
                        </p>

                        <div className="mt-7 inline-flex items-center p-1.5 rounded-2xl bg-[#F6F9FE] border border-slate-200">
                            <button
                                onClick={() => setYearly(false)}
                                className={`px-5 py-2 rounded-xl text-xs font-bold transition ${
                                    !yearly ? "bg-[#0059D9] text-white shadow-sm" : "text-slate-600 hover:text-[#0A0E28]"
                                }`}
                            >
                                Bulanan
                            </button>
                            <button
                                onClick={() => setYearly(true)}
                                className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                                    yearly ? "bg-[#0059D9] text-white shadow-sm" : "text-slate-600 hover:text-[#0A0E28]"
                                }`}
                            >
                                Tahunan
                                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                                    yearly ? "bg-[#FCC800] text-[#0A0E28]" : "bg-[#FFF8DB] text-[#0A0E28]"
                                }`}>
                                    Hemat
                                </span>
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
                                    className={`rounded-3xl p-7 flex flex-col justify-between border transition ${
                                        featured
                                            ? "bg-[#0A0E28] text-white border-[#0059D9] shadow-2xl shadow-[#0A0E28]/25 relative"
                                            : "bg-white text-[#0A0E28] border-slate-200/90 shadow-sm hover:shadow-md"
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className={`text-lg font-extrabold ${featured ? "text-white" : "text-[#0A0E28]"}`}>
                                                {plan.name}
                                            </h3>
                                            {featured && (
                                                <span className="px-3 py-1 rounded-full bg-[#FCC800] text-[#0A0E28] text-[11px] font-extrabold">
                                                    Paling Populer
                                                </span>
                                            )}
                                        </div>
                                        <p className={`text-xs min-h-[32px] ${featured ? "text-slate-300" : "text-slate-500"}`}>
                                            {plan.description || "Cocok untuk operasional bisnis Anda."}
                                        </p>
                                        <div className="mt-6 mb-6">
                                            <span className={`text-3xl font-extrabold ${featured ? "text-white" : "text-[#0A0E28]"}`}>
                                                {fmtRp(price)}
                                            </span>
                                            {Number(price) > 0 && (
                                                <span className={`text-xs ml-1 ${featured ? "text-slate-300" : "text-slate-500"}`}>
                                                    / {yearly ? "tahun" : "bulan"}
                                                </span>
                                            )}
                                        </div>
                                        <ul className={`space-y-2.5 text-sm mb-8 ${featured ? "text-slate-200" : "text-slate-600"}`}>
                                            {(plan.features || []).map((f) => (
                                                <li key={f} className="flex items-center gap-2.5">
                                                    <Check className={`w-4 h-4 shrink-0 ${featured ? "text-[#FCC800]" : "text-[#0059D9]"}`} />
                                                    <span className="capitalize">{String(f).replace(/[-_]/g, " ")}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <Link
                                        href={route("tenant.register.create")}
                                        className={`w-full py-3.5 rounded-xl text-center text-sm font-bold transition ${
                                            featured
                                                ? "bg-[#FCC800] hover:bg-[#E5B500] text-[#0A0E28] shadow-lg shadow-[#FCC800]/20"
                                                : "bg-[#0059D9] hover:bg-[#0648B7] text-white"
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

            {/* Bottom CTA Banner */}
            <section className="py-16 px-4 sm:px-6 lg:px-8 bg-[#F6F9FE]">
                <div className="max-w-5xl mx-auto rounded-3xl bg-[#0A0E28] p-8 sm:p-12 text-center relative overflow-hidden shadow-xl">
                    <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#0059D9]/30 blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-[#FCC800]/15 blur-3xl pointer-events-none" />
                    <div className="relative">
                        <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
                            Siap Modernisasi Bisnis Anda Hari Ini?
                        </h2>
                        <p className="text-slate-300 mt-3 max-w-xl mx-auto text-sm sm:text-base">
                            Daftar sekarang dan dapatkan subdomain kasir cloud siap pakai dalam hitungan detik.
                        </p>
                        <div className="mt-7">
                            <Link
                                href={route("tenant.register.create")}
                                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#FCC800] hover:bg-[#E5B500] text-[#0A0E28] font-extrabold text-sm sm:text-base shadow-lg shadow-[#FCC800]/20 transition"
                            >
                                Buat Toko Gratis Sekarang
                                <ArrowRight className="w-5 h-5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-white border-t border-slate-200/80 py-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <img src="/images/logo.png" alt="BuildyPOS" className="h-8 w-auto object-contain" />
                        <span className="text-xs text-slate-500">
                            © {new Date().getFullYear()} BuildyPOS — Smart POS for Smart Business
                        </span>
                    </div>
                    <div className="flex items-center gap-6 text-xs font-semibold text-slate-600">
                        <a href="#fitur" className="hover:text-[#0059D9]">Fitur</a>
                        <a href="#harga" className="hover:text-[#0059D9]">Harga</a>
                        <Link href={route("tenant.register.create")} className="hover:text-[#0059D9]">Daftar Toko</Link>
                        <a href={`https://download.${centralDomain}`} className="hover:text-[#0059D9]">Download</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
