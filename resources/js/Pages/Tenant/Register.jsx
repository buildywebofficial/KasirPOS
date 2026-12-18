import { useEffect, useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { ShieldCheck, ArrowRight } from "lucide-react";

export default function Register({ captchaQuestion = "Berapa hasil 2 + 3?" }) {
    const { data, setData, post, processing, errors } = useForm({
        store_name: "",
        subdomain: "",
        email: "",
        password: "",
        captcha_answer: "",
        website: "",
    });

    const [domainBase, setDomainBase] = useState(".buildypos.store");

    useEffect(() => {
        if (typeof window !== "undefined") {
            setDomainBase("." + window.location.host);
        }
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route("tenant.register.store"));
    };

    return (
        <div className="min-h-screen bg-[#F6F9FE] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <Head title="Daftar Toko Baru — BuildyPOS" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <Link href="/" className="inline-block">
                    <img src="/images/logo.png" alt="BuildyPOS" className="mx-auto h-12 w-auto object-contain" />
                </Link>
                <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold text-[#0A0E28]">
                    Buat Toko BuildyPOS Anda
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                    Gratis mulai sekarang — subdomain &amp; kasir siap pakai dalam hitungan detik.
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-[#0A0E28]/5 p-6 sm:p-8">
                    <form className="space-y-5" onSubmit={submit}>
                        {/* Honeypot anti-bot field (hidden from real users) */}
                        <div className="hidden" aria-hidden="true">
                            <input
                                type="text"
                                name="website"
                                tabIndex="-1"
                                autoComplete="off"
                                value={data.website}
                                onChange={(e) => setData("website", e.target.value)}
                            />
                        </div>

                        <div>
                            <label htmlFor="store_name" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                Nama Toko / Bisnis
                            </label>
                            <input
                                id="store_name"
                                type="text"
                                value={data.store_name}
                                onChange={(e) => setData("store_name", e.target.value)}
                                placeholder="Contoh: Kopi Nusantara"
                                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                required
                            />
                            {errors.store_name && <p className="mt-1 text-xs text-rose-600">{errors.store_name}</p>}
                        </div>

                        <div>
                            <label htmlFor="subdomain" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                Alamat Toko (Subdomain)
                            </label>
                            <div className="flex rounded-xl shadow-sm">
                                <input
                                    id="subdomain"
                                    type="text"
                                    value={data.subdomain}
                                    onChange={(e) => setData("subdomain", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                                    placeholder="kopinusantara"
                                    className="flex-1 min-w-0 block w-full rounded-l-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                    required
                                />
                                <span className="inline-flex items-center px-3.5 rounded-r-xl border border-l-0 border-slate-200 bg-slate-50 text-slate-500 text-xs font-semibold">
                                    {domainBase}
                                </span>
                            </div>
                            {errors.subdomain && <p className="mt-1 text-xs text-rose-600">{errors.subdomain}</p>}
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                Email Pemilik (Owner)
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData("email", e.target.value)}
                                placeholder="owner@tokoanda.com"
                                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                required
                            />
                            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                Password (min. 8 karakter)
                            </label>
                            <input
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData("password", e.target.value)}
                                placeholder="••••••••"
                                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                required
                                minLength={8}
                            />
                            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                        </div>

                        {/* Math CAPTCHA */}
                        <div className="bg-[#F6F9FE] border border-slate-200/80 rounded-2xl p-4">
                            <label htmlFor="captcha_answer" className="flex items-center gap-1.5 text-xs font-bold text-[#0A0E28] mb-2">
                                <ShieldCheck className="w-4 h-4 text-[#0059D9]" />
                                Verifikasi Keamanan: <span className="text-[#0059D9]">{captchaQuestion}</span>
                            </label>
                            <input
                                id="captcha_answer"
                                type="number"
                                value={data.captcha_answer}
                                onChange={(e) => setData("captcha_answer", e.target.value)}
                                placeholder="Ketik angka jawaban..."
                                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                required
                            />
                            {errors.captcha_answer && <p className="mt-1 text-xs text-rose-600">{errors.captcha_answer}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] text-white text-sm font-bold shadow-lg shadow-[#0059D9]/25 transition disabled:opacity-50"
                        >
                            {processing ? "Menyiapkan Toko Anda..." : "Buat Toko Sekarang"}
                            {!processing && <ArrowRight className="w-4 h-4" />}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
