import { useEffect, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import axios from "axios";
import {
    ShieldCheck, ArrowRight, Loader2, CheckCircle2, XCircle, Circle,
    Copy, ExternalLink, RotateCcw, Sparkles, Pause, Play
} from "lucide-react";

export default function Register({ captchaQuestion: initialCaptcha = "Berapa hasil 2 + 3?" }) {
    const [form, setForm] = useState({
        store_name: "",
        subdomain: "",
        email: "",
        password: "",
        captcha_answer: "",
        website: "",
    });
    const [captchaQuestion, setCaptchaQuestion] = useState(initialCaptcha);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [domainBase, setDomainBase] = useState(".buildypos.store");

    // Provisioning state
    const [prov, setProv] = useState(null);
    const [countdown, setCountdown] = useState(6);
    const [autoRedirectPaused, setAutoRedirectPaused] = useState(false);
    const [copied, setCopied] = useState("");
    const pollRef = useRef(null);
    const startedAtRef = useRef(null);

    useEffect(() => {
        if (typeof window !== "undefined") {
            setDomainBase("." + window.location.host);
        }
        return () => {
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, []);

    // Auto-redirect countdown when completed
    useEffect(() => {
        if (prov?.status !== "completed" || !prov?.result?.url || autoRedirectPaused) return;
        if (countdown <= 0) {
            window.location.href = prov.result.url;
            return;
        }
        const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [prov?.status, prov?.result?.url, countdown, autoRedirectPaused]);

    const startPolling = (statusUrl) => {
        startedAtRef.current = Date.now();
        if (pollRef.current) clearInterval(pollRef.current);

        const poll = async () => {
            if (Date.now() - startedAtRef.current > 90000) {
                clearInterval(pollRef.current);
                setProv((prev) => ({
                    ...(prev || {}),
                    status: "failed",
                    error: "Waktu pembuatan toko melebihi batas (timeout). Silakan muat ulang atau hubungi support.",
                }));
                return;
            }

            try {
                const res = await axios.get(statusUrl);
                setProv(res.data);
                if (res.data.status === "completed" || res.data.status === "failed") {
                    clearInterval(pollRef.current);
                }
            } catch (err) {
                clearInterval(pollRef.current);
                setProv((prev) => ({
                    ...(prev || {}),
                    status: "failed",
                    error: err?.response?.data?.error || "Koneksi terputus saat memantau pembuatan toko. Silakan coba lagi.",
                }));
            }
        };

        poll();
        pollRef.current = setInterval(poll, 1000);
    };

    const submit = async (e) => {
        e.preventDefault();
        setErrors({});
        setSubmitting(true);

        try {
            const res = await axios.post(route("tenant.register.store"), form, {
                headers: { Accept: "application/json" },
            });

            setCountdown(6);
            setAutoRedirectPaused(false);
            setProv({
                status: "processing",
                store_name: form.store_name,
                subdomain: form.subdomain,
                percent: 10,
                steps: [
                    { id: 1, label: "Membuat database toko...", status: "active" },
                    { id: 2, label: "Menyiapkan akun owner & kasir...", status: "pending" },
                    { id: 3, label: "Mengkonfigurasi paket & kuota...", status: "pending" },
                    { id: 4, label: "Menerapkan SSL subdomain...", status: "pending" },
                    { id: 5, label: "Selesai! Menyiapkan halaman login...", status: "pending" },
                ],
                error: null,
                result: null,
            });

            startPolling(res.data.status_url);
        } catch (err) {
            const resp = err?.response;
            if (resp?.status === 422) {
                setErrors(resp.data?.errors || { store_name: [resp.data?.message || "Data tidak valid."] });
                if (resp.data?.captchaQuestion) {
                    setCaptchaQuestion(resp.data.captchaQuestion);
                    setForm((f) => ({ ...f, captcha_answer: "" }));
                }
            } else if (resp?.status === 429) {
                setErrors({ store_name: ["Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit."] });
            } else {
                setErrors({ store_name: ["Terjadi kesalahan server. Silakan coba lagi."] });
            }
        } finally {
            setSubmitting(false);
        }
    };

    const copyText = (text, label) => {
        navigator.clipboard.writeText(text);
        setCopied(label);
        setTimeout(() => setCopied(""), 2000);
    };

    const fieldError = (key) => {
        const val = errors?.[key];
        return Array.isArray(val) ? val[0] : val;
    };

    return (
        <div className="min-h-screen bg-[#F6F9FE] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <Head title="Daftar Toko Baru — BuildyPOS" />

            <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
                <Link href="/" className="inline-block">
                    <img src="/images/logo.png" alt="BuildyPOS" className="mx-auto h-12 w-auto object-contain" />
                </Link>
                <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold text-[#0A0E28]">
                    {prov ? (prov.status === "completed" ? "Toko Anda Siap Digunakan!" : prov.status === "failed" ? "Pembuatan Toko Gagal" : "Menyiapkan Toko Anda...") : "Buat Toko BuildyPOS Anda"}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                    {prov
                        ? `${prov.store_name || form.store_name} · ${prov.subdomain || form.subdomain}${domainBase}`
                        : "Gratis mulai sekarang — subdomain & kasir siap pakai dalam hitungan detik."}
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-[#0A0E28]/5 p-6 sm:p-8">
                    {!prov ? (
                        <form className="space-y-5" onSubmit={submit}>
                            <div className="hidden" aria-hidden="true">
                                <input
                                    type="text"
                                    name="website"
                                    tabIndex="-1"
                                    autoComplete="off"
                                    value={form.website}
                                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                                />
                            </div>

                            <div>
                                <label htmlFor="store_name" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                    Nama Toko / Bisnis
                                </label>
                                <input
                                    id="store_name"
                                    type="text"
                                    value={form.store_name}
                                    onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                                    placeholder="Contoh: Kopi Nusantara"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                    required
                                />
                                {fieldError("store_name") && <p className="mt-1 text-xs text-rose-600">{fieldError("store_name")}</p>}
                            </div>

                            <div>
                                <label htmlFor="subdomain" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                    Alamat Toko (Subdomain)
                                </label>
                                <div className="flex rounded-xl shadow-sm">
                                    <input
                                        id="subdomain"
                                        type="text"
                                        value={form.subdomain}
                                        onChange={(e) => setForm({ ...form, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                                        placeholder="kopinusantara"
                                        className="flex-1 min-w-0 block w-full rounded-l-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                        required
                                    />
                                    <span className="inline-flex items-center px-3.5 rounded-r-xl border border-l-0 border-slate-200 bg-slate-50 text-slate-500 text-xs font-semibold">
                                        {domainBase}
                                    </span>
                                </div>
                                {fieldError("subdomain") && <p className="mt-1 text-xs text-rose-600">{fieldError("subdomain")}</p>}
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                    Email Pemilik (Owner)
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    placeholder="owner@tokoanda.com"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                    required
                                />
                                {fieldError("email") && <p className="mt-1 text-xs text-rose-600">{fieldError("email")}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                    Password (min. 8 karakter)
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                    placeholder="••••••••"
                                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                    required
                                    minLength={8}
                                />
                                {fieldError("password") && <p className="mt-1 text-xs text-rose-600">{fieldError("password")}</p>}
                            </div>

                            <div className="bg-[#F6F9FE] border border-slate-200/80 rounded-2xl p-4">
                                <label htmlFor="captcha_answer" className="flex items-center gap-1.5 text-xs font-bold text-[#0A0E28] mb-2">
                                    <ShieldCheck className="w-4 h-4 text-[#0059D9]" />
                                    Verifikasi Keamanan: <span className="text-[#0059D9]">{captchaQuestion}</span>
                                </label>
                                <input
                                    id="captcha_answer"
                                    type="number"
                                    value={form.captcha_answer}
                                    onChange={(e) => setForm({ ...form, captcha_answer: e.target.value })}
                                    placeholder="Ketik angka jawaban..."
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                    required
                                />
                                {fieldError("captcha_answer") && <p className="mt-1 text-xs text-rose-600">{fieldError("captcha_answer")}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] text-white text-sm font-bold shadow-lg shadow-[#0059D9]/25 transition disabled:opacity-50"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" /> Memulai Pembuatan Toko...
                                    </>
                                ) : (
                                    <>
                                        Buat Toko Sekarang <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    ) : (
                        <div className="space-y-6">
                            {/* Progress Bar */}
                            <div>
                                <div className="flex items-center justify-between text-xs font-bold mb-2">
                                    <span className="text-[#0A0E28]">
                                        {prov.status === "completed" ? "Semua tahap selesai!" : prov.status === "failed" ? "Proses terhenti" : "Progres Pembuatan Toko"}
                                    </span>
                                    <span className="text-[#0059D9]">{prov.percent || 0}%</span>
                                </div>
                                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            prov.status === "failed"
                                                ? "bg-rose-500"
                                                : prov.status === "completed"
                                                    ? "bg-emerald-500"
                                                    : "bg-gradient-to-r from-[#0059D9] to-[#FCC800]"
                                        }`}
                                        style={{ width: `${prov.percent || 10}%` }}
                                    />
                                </div>
                            </div>

                            {/* Step-by-Step Checklist */}
                            <div className="space-y-2.5">
                                {(prov.steps || []).map((step) => (
                                    <div
                                        key={step.id}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm transition-all ${
                                            step.status === "done"
                                                ? "bg-emerald-50/60 border-emerald-200/70 text-emerald-900 font-semibold"
                                                : step.status === "active"
                                                    ? "bg-[#EBF3FF] border-[#0059D9]/40 text-[#0A0E28] font-bold shadow-sm"
                                                    : step.status === "error"
                                                        ? "bg-rose-50 border-rose-200 text-rose-800 font-semibold"
                                                        : "bg-slate-50/70 border-slate-100 text-slate-400"
                                        }`}
                                    >
                                        {step.status === "done" && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                                        {step.status === "active" && <Loader2 className="w-5 h-5 text-[#0059D9] animate-spin shrink-0" />}
                                        {step.status === "error" && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                                        {step.status === "pending" && <Circle className="w-5 h-5 text-slate-300 shrink-0" />}
                                        <span>{step.label}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Error Box */}
                            {prov.status === "failed" && (
                                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-3">
                                    <p className="text-xs font-bold text-rose-800 uppercase">Terjadi Kendala</p>
                                    <p className="text-sm text-rose-700">{prov.error}</p>
                                    <button
                                        type="button"
                                        onClick={() => window.location.reload()}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" /> Coba Daftar Ulang
                                    </button>
                                </div>
                            )}

                            {/* Completed Box + Auto-Redirect */}
                            {prov.status === "completed" && prov.result && (
                                <div className="space-y-4 pt-2 border-t border-slate-100">
                                    <div className="bg-[#FFF8DB] border border-[#FCC800]/70 rounded-2xl p-4 space-y-2.5">
                                        <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A0E28]">
                                            <Sparkles className="w-4 h-4 text-[#0059D9]" />
                                            Akun Kasir Default (Simpan Sebelum Masuk)
                                        </div>
                                        <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2 border border-slate-200 text-xs">
                                            <span className="font-mono text-slate-800">{prov.result.kasirEmail}</span>
                                            <button type="button" onClick={() => copyText(prov.result.kasirEmail, "email")} className="text-[#0059D9] font-bold inline-flex items-center gap-1">
                                                <Copy className="w-3.5 h-3.5" /> {copied === "email" ? "Tersalin!" : "Salin"}
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2 border border-slate-200 text-xs">
                                            <span className="font-mono font-bold text-slate-900">{prov.result.kasirPassword}</span>
                                            <button type="button" onClick={() => copyText(prov.result.kasirPassword, "pass")} className="text-[#0059D9] font-bold inline-flex items-center gap-1">
                                                <Copy className="w-3.5 h-3.5" /> {copied === "pass" ? "Tersalin!" : "Salin"}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        <a
                                            href={prov.result.url}
                                            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] text-white text-sm font-bold shadow-md shadow-[#0059D9]/25 transition"
                                        >
                                            Masuk ke Toko Sekarang <ExternalLink className="w-4 h-4" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => setAutoRedirectPaused((p) => !p)}
                                            className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                                        >
                                            {autoRedirectPaused ? <><Play className="w-3.5 h-3.5" /> Lanjut</> : <><Pause className="w-3.5 h-3.5" /> Tahan ({countdown}s)</>}
                                        </button>
                                    </div>

                                    {!autoRedirectPaused && (
                                        <p className="text-center text-xs text-slate-500">
                                            Mengarahkan otomatis ke halaman login dalam <strong className="text-[#0059D9]">{countdown} detik</strong>...
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
