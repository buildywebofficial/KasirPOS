import React, { useEffect, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import axios from "axios";
import {
    ShieldCheck, ArrowRight, Loader2, CheckCircle2, XCircle, Circle,
    Copy, ExternalLink, RotateCcw, Sparkles, Pause, Play
} from "lucide-react";

class RegisterErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, message: "" };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, message: error?.message || "Terjadi kesalahan tampilan." };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[#F6F9FE] flex items-center justify-center p-4 notranslate" translate="no">
                    <div className="w-full max-w-md bg-white rounded-3xl border border-rose-200 p-6 text-center shadow-lg space-y-4">
                        <img src="/images/logo.png" alt="BuildyPOS" className="mx-auto h-10 w-auto object-contain" />
                        <h2 className="text-lg font-extrabold text-rose-700"><span>Terjadi Kendala Tampilan</span></h2>
                        <p className="text-sm text-slate-600"><span>{this.state.message}</span></p>
                        <button
                            type="button"
                            onClick={() => {
                                try { sessionStorage.removeItem("buildypos_prov"); } catch {}
                                window.location.reload();
                            }}
                            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0059D9] text-white text-sm font-bold"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>Muat Ulang Halaman</span>
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

const DEFAULT_STEPS = [
    { id: 1, label: "Membuat database toko...", status: "active" },
    { id: 2, label: "Menyiapkan akun owner & kasir...", status: "pending" },
    { id: 3, label: "Mengkonfigurasi paket & kuota...", status: "pending" },
    { id: 4, label: "Menerapkan SSL subdomain...", status: "pending" },
    { id: 5, label: "Selesai! Menyiapkan halaman login...", status: "pending" },
];

function RegisterContent({ captchaQuestion: initialCaptcha = "Berapa hasil 2 + 3?" }) {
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

    const [prov, setProv] = useState(null);
    const [elapsed, setElapsed] = useState(0);
    const [countdown, setCountdown] = useState(6);
    const [autoRedirectPaused, setAutoRedirectPaused] = useState(false);
    const [copied, setCopied] = useState("");

    const isMountedRef = useRef(true);
    const pollRef = useRef(null);
    const copiedTimerRef = useRef(null);
    const startedAtRef = useRef(null);

    const clearSavedSession = () => {
        try { sessionStorage.removeItem("buildypos_prov"); } catch {}
    };

    const stopPolling = () => {
        if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
        }
    };

    const startPolling = (statusUrl) => {
        startedAtRef.current = Date.now();
        if (isMountedRef.current) setElapsed(0);
        stopPolling();

        const poll = async () => {
            if (!isMountedRef.current) {
                stopPolling();
                return;
            }
            const sec = Math.floor((Date.now() - startedAtRef.current) / 1000);
            setElapsed(sec);

            if (sec > 90) {
                stopPolling();
                clearSavedSession();
                setProv((prev) => ({
                    ...(prev || {}),
                    steps: Array.isArray(prev?.steps) ? prev.steps : DEFAULT_STEPS,
                    status: "failed",
                    error: "Waktu pembuatan toko melebihi batas (90 detik). Silakan muat ulang atau hubungi support.",
                }));
                return;
            }

            try {
                const res = await axios.get(statusUrl, {
                    headers: { Accept: "application/json" },
                    timeout: 15000,
                });
                if (!isMountedRef.current) return;
                const payload = res?.data;
                if (!payload || typeof payload !== "object" || !payload.status) {
                    throw new Error("Format respons server tidak valid.");
                }
                setProv({
                    ...payload,
                    steps: Array.isArray(payload.steps) ? payload.steps : DEFAULT_STEPS,
                });
                if (payload.status === "completed" || payload.status === "failed") {
                    stopPolling();
                    clearSavedSession();
                }
            } catch (err) {
                stopPolling();
                clearSavedSession();
                if (!isMountedRef.current) return;
                setProv((prev) => ({
                    ...(prev || {}),
                    steps: Array.isArray(prev?.steps) ? prev.steps : DEFAULT_STEPS,
                    status: "failed",
                    error: err?.response?.data?.error || err?.message || "Koneksi terputus saat memantau pembuatan toko. Silakan coba lagi.",
                }));
            }
        };

        poll();
        pollRef.current = setInterval(poll, 1200);
    };

    useEffect(() => {
        isMountedRef.current = true;
        if (typeof window !== "undefined") {
            setDomainBase("." + window.location.host);
            try {
                const saved = sessionStorage.getItem("buildypos_prov");
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed?.status_url && Date.now() - (parsed.ts || 0) < 120000) {
                        setProv({
                            status: "processing",
                            store_name: parsed.store_name || "Toko Anda",
                            subdomain: parsed.subdomain || "",
                            percent: 15,
                            steps: DEFAULT_STEPS,
                            error: null,
                            result: null,
                        });
                        startPolling(parsed.status_url);
                    } else {
                        clearSavedSession();
                    }
                }
            } catch {
                clearSavedSession();
            }
        }
        return () => {
            isMountedRef.current = false;
            stopPolling();
            if (copiedTimerRef.current) {
                clearTimeout(copiedTimerRef.current);
                copiedTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (prov?.status !== "completed" || !prov?.result?.url || autoRedirectPaused) return;
        if (countdown <= 0) {
            window.location.href = prov.result.url;
            return;
        }
        const t = setTimeout(() => {
            if (isMountedRef.current) setCountdown((c) => c - 1);
        }, 1000);
        return () => clearTimeout(t);
    }, [prov?.status, prov?.result?.url, countdown, autoRedirectPaused]);

    const submit = async (e) => {
        e.preventDefault();
        setErrors({});
        setSubmitting(true);

        try {
            if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            const csrf = document.querySelector("meta[name=\"csrf-token\"]")?.getAttribute("content") || "";
            const res = await axios.post(route("tenant.register.store"), form, {
                headers: {
                    Accept: "application/json",
                    ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
                },
                timeout: 20000,
            });
            if (!isMountedRef.current) return;

            if (!res?.data || typeof res.data !== "object" || !res.data.status_url) {
                throw new Error("Server tidak mengembalikan URL status pembuatan toko.");
            }

            try {
                sessionStorage.setItem("buildypos_prov", JSON.stringify({
                    status_url: res.data.status_url,
                    store_name: form.store_name,
                    subdomain: form.subdomain,
                    ts: Date.now(),
                }));
            } catch {}

            setCountdown(6);
            setAutoRedirectPaused(false);
            setProv({
                status: "processing",
                store_name: form.store_name,
                subdomain: form.subdomain,
                percent: 12,
                steps: DEFAULT_STEPS,
                error: null,
                result: null,
            });

            if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
            }

            startPolling(res.data.status_url);
        } catch (err) {
            if (!isMountedRef.current) return;
            const resp = err?.response;
            if (resp?.status === 422) {
                setErrors(resp.data?.errors || { store_name: [resp.data?.message || "Data tidak valid."] });
                if (resp.data?.captchaQuestion) {
                    setCaptchaQuestion(resp.data.captchaQuestion);
                    setForm((f) => ({ ...f, captcha_answer: "" }));
                }
            } else if (resp?.status === 419) {
                setErrors({ store_name: ["Sesi halaman kadaluarsa. Silakan muat ulang halaman lalu coba lagi."] });
            } else if (resp?.status === 429) {
                setErrors({ store_name: ["Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit."] });
            } else {
                setErrors({ store_name: [err?.message || "Terjadi kesalahan server. Silakan coba lagi."] });
            }
        } finally {
            if (isMountedRef.current) setSubmitting(false);
        }
    };

    const copyText = (text, label) => {
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(text);
        }
        setCopied(label);
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) setCopied("");
        }, 2000);
    };

    const fieldError = (key) => {
        const val = errors?.[key];
        return Array.isArray(val) ? val[0] : val;
    };

    const displayPercent = prov?.status === "processing"
        ? Math.min(prov.percent < 40 ? Math.max(prov.percent || 12, 12 + Math.min(26, elapsed)) : prov.percent, 96)
        : (prov?.percent || 0);

    const headingText = prov
        ? (prov.status === "completed" ? "Toko Anda Siap Digunakan!" : prov.status === "failed" ? "Pembuatan Toko Gagal" : "Menyiapkan Toko Anda...")
        : "Buat Toko BuildyPOS Anda";

    const subtitleText = prov
        ? `${prov.store_name || form.store_name} · ${prov.subdomain || form.subdomain}${domainBase}`
        : "Gratis mulai sekarang — subdomain & kasir siap pakai dalam hitungan detik.";

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#F6F9FE] flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 notranslate" translate="no">
            <Head title="Daftar Toko Baru — BuildyPOS" />

            <div className="mx-auto w-full max-w-md sm:max-w-lg text-center">
                <Link href="/" className="inline-block">
                    <img src="/images/logo.png" alt="BuildyPOS" className="mx-auto h-10 sm:h-12 w-auto object-contain" />
                </Link>
                <h2 className="mt-4 text-xl sm:text-3xl font-extrabold text-[#0A0E28] leading-tight">
                    <span key={headingText}>{headingText}</span>
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 break-words px-2">
                    <span key={subtitleText}>{subtitleText}</span>
                </p>
            </div>

            <div className="mt-6 sm:mt-8 mx-auto w-full max-w-md sm:max-w-lg">
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-[#0A0E28]/5 p-5 sm:p-8">
                    {!prov ? (
                        <div key="register-form-view">
                            <form className="space-y-4 sm:space-y-5" onSubmit={submit}>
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
                                        <span>Nama Toko / Bisnis</span>
                                    </label>
                                    <input
                                        id="store_name"
                                        type="text"
                                        value={form.store_name}
                                        onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                                        placeholder="Contoh: Kopi Nusantara"
                                        className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                        required
                                    />
                                    {fieldError("store_name") && <p className="mt-1 text-xs text-rose-600"><span>{fieldError("store_name")}</span></p>}
                                </div>

                                <div>
                                    <label htmlFor="subdomain" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                        <span>Alamat Toko (Subdomain)</span>
                                    </label>
                                    <div className="flex rounded-xl shadow-sm min-w-0">
                                        <input
                                            id="subdomain"
                                            type="text"
                                            value={form.subdomain}
                                            onChange={(e) => setForm({ ...form, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                                            placeholder="kopinusantara"
                                            className="flex-1 min-w-0 w-full min-h-[44px] rounded-l-xl border border-slate-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                            required
                                        />
                                        <span className="inline-flex items-center px-2.5 sm:px-3.5 rounded-r-xl border border-l-0 border-slate-200 bg-slate-50 text-slate-500 text-xs font-semibold shrink-0 max-w-[45%] truncate">
                                            {domainBase}
                                        </span>
                                    </div>
                                    {fieldError("subdomain") && <p className="mt-1 text-xs text-rose-600"><span>{fieldError("subdomain")}</span></p>}
                                </div>

                                <div>
                                    <label htmlFor="email" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                        <span>Email Pemilik (Owner)</span>
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        placeholder="owner@tokoanda.com"
                                        className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                        required
                                    />
                                    {fieldError("email") && <p className="mt-1 text-xs text-rose-600"><span>{fieldError("email")}</span></p>}
                                </div>

                                <div>
                                    <label htmlFor="password" className="block text-xs font-bold text-[#0A0E28] mb-1.5">
                                        <span>Password (min. 8 karakter)</span>
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        placeholder="••••••••"
                                        className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                        required
                                        minLength={8}
                                    />
                                    {fieldError("password") && <p className="mt-1 text-xs text-rose-600"><span>{fieldError("password")}</span></p>}
                                </div>

                                <div className="bg-[#F6F9FE] border border-slate-200/80 rounded-2xl p-3.5 sm:p-4">
                                    <label htmlFor="captcha_answer" className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#0A0E28] mb-2">
                                        <ShieldCheck className="w-4 h-4 text-[#0059D9] shrink-0" />
                                        <span>Verifikasi Keamanan:</span>
                                        <span className="text-[#0059D9]" key={captchaQuestion}>{captchaQuestion}</span>
                                    </label>
                                    <input
                                        id="captcha_answer"
                                        type="number"
                                        inputMode="numeric"
                                        value={form.captcha_answer}
                                        onChange={(e) => setForm({ ...form, captcha_answer: e.target.value })}
                                        placeholder="Ketik angka jawaban..."
                                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-base sm:text-sm focus:border-[#0059D9] focus:ring-2 focus:ring-[#EBF3FF]"
                                        required
                                    />
                                    {fieldError("captcha_answer") && <p className="mt-1 text-xs text-rose-600"><span>{fieldError("captcha_answer")}</span></p>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] active:scale-[0.99] text-white text-sm font-bold shadow-lg shadow-[#0059D9]/25 transition disabled:opacity-50"
                                >
                                    {submitting ? (
                                        <span key="btn-loading" className="inline-flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Memulai Pembuatan Toko...</span>
                                        </span>
                                    ) : (
                                        <span key="btn-idle" className="inline-flex items-center gap-2">
                                            <span>Buat Toko Sekarang</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </span>
                                    )}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div key="register-progress-view" className="space-y-5">
                            <div>
                                <div className="flex items-center justify-between text-xs font-bold mb-2 gap-2">
                                    <span className="text-[#0A0E28]">
                                        {prov.status === "completed"
                                            ? "Semua tahap selesai!"
                                            : prov.status === "failed"
                                                ? "Proses terhenti"
                                                : `Progres Pembuatan Toko${elapsed > 0 ? ` (${elapsed} dtk)` : ""}`}
                                    </span>
                                    <span className="text-[#0059D9] shrink-0">{displayPercent}%</span>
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
                                        style={{ width: `${Math.max(10, displayPercent)}%` }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                {(Array.isArray(prov.steps) ? prov.steps : DEFAULT_STEPS).map((step) => (
                                    <div
                                        key={`step-${step.id}`}
                                        className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl border text-xs sm:text-sm transition-all ${
                                            step.status === "done"
                                                ? "bg-emerald-50/60 border-emerald-200/70 text-emerald-900 font-semibold"
                                                : step.status === "active"
                                                    ? "bg-[#EBF3FF] border-[#0059D9]/40 text-[#0A0E28] font-bold shadow-sm"
                                                    : step.status === "error"
                                                        ? "bg-rose-50 border-rose-200 text-rose-800 font-semibold"
                                                        : "bg-slate-50/70 border-slate-100 text-slate-400"
                                        }`}
                                    >
                                        <span className="shrink-0 flex items-center">
                                            {step.status === "done" && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                                            {step.status === "active" && <Loader2 className="w-5 h-5 text-[#0059D9] animate-spin" />}
                                            {step.status === "error" && <XCircle className="w-5 h-5 text-rose-500" />}
                                            {step.status === "pending" && <Circle className="w-5 h-5 text-slate-300" />}
                                        </span>
                                        <span className="break-words">{step.label}</span>
                                    </div>
                                ))}
                            </div>

                            {prov.status === "failed" && (
                                <div key="prov-error-box" className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-3">
                                    <p className="text-xs font-bold text-rose-800 uppercase"><span>Terjadi Kendala</span></p>
                                    <p className="text-xs sm:text-sm text-rose-700 break-words"><span>{prov.error}</span></p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            clearSavedSession();
                                            window.location.reload();
                                        }}
                                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Coba Daftar Ulang</span>
                                    </button>
                                </div>
                            )}

                            {prov.status === "completed" && prov.result && (
                                <div key="prov-done-box" className="space-y-4 pt-2 border-t border-slate-100">
                                    <div className="bg-[#FFF8DB] border border-[#FCC800]/70 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                                        <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A0E28]">
                                            <Sparkles className="w-4 h-4 text-[#0059D9] shrink-0" />
                                            <span>Akun Kasir Default (Simpan Sebelum Masuk)</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2.5 border border-slate-200 text-xs">
                                            <span className="font-mono text-slate-800 break-all">{prov.result.kasirEmail}</span>
                                            <button type="button" onClick={() => copyText(prov.result.kasirEmail, "email")} className="shrink-0 min-h-[32px] px-2 text-[#0059D9] font-bold inline-flex items-center gap-1">
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>{copied === "email" ? "Tersalin!" : "Salin"}</span>
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2.5 border border-slate-200 text-xs">
                                            <span className="font-mono font-bold text-slate-900 break-all">{prov.result.kasirPassword}</span>
                                            <button type="button" onClick={() => copyText(prov.result.kasirPassword, "pass")} className="shrink-0 min-h-[32px] px-2 text-[#0059D9] font-bold inline-flex items-center gap-1">
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>{copied === "pass" ? "Tersalin!" : "Salin"}</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        <a
                                            href={prov.result.url}
                                            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0059D9] hover:bg-[#0648B7] text-white text-sm font-bold shadow-md shadow-[#0059D9]/25 transition"
                                        >
                                            <span>Masuk ke Toko Sekarang</span>
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => setAutoRedirectPaused((p) => !p)}
                                            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                                        >
                                            {autoRedirectPaused ? (
                                                <span key="btn-resume" className="inline-flex items-center gap-1.5"><Play className="w-3.5 h-3.5" /><span>Lanjut</span></span>
                                            ) : (
                                                <span key="btn-pause" className="inline-flex items-center gap-1.5"><Pause className="w-3.5 h-3.5" /><span>Tahan ({countdown}s)</span></span>
                                            )}
                                        </button>
                                    </div>

                                    {!autoRedirectPaused && (
                                        <p className="text-center text-xs text-slate-500">
                                            <span>Mengarahkan otomatis ke halaman login dalam </span>
                                            <strong className="text-[#0059D9]">{countdown} detik</strong>
                                            <span>...</span>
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

export default function Register(props) {
    return (
        <RegisterErrorBoundary>
            <RegisterContent {...props} />
        </RegisterErrorBoundary>
    );
}
