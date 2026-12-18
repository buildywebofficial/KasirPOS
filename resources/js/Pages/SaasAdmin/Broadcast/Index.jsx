import { Head, useForm } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { Megaphone, Send, History } from "lucide-react";

export default function BroadcastIndex({ plans = [], tenants = [], recentBroadcasts = [] }) {
    const { data, setData, post, processing, reset, errors } = useForm({
        title: "",
        message: "",
        type: "info",
        url: "",
        audience: "all",
        plan_id: "",
        tenant_id: "",
    });

    const submit = (e) => {
        e.preventDefault();
        post(route("admin.broadcast.store"), { onSuccess: () => reset("title", "message", "url") });
    };

    return (
        <SaasAdminLayout>
            <Head title="Targeted Broadcast" />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">Targeted Broadcast & Pengumuman</h1>
                <p className="text-sm text-slate-500 mt-1">Kirim notifikasi in-app ke semua tenant atau target segmen tertentu.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Penerima</label>
                            <select
                                value={data.audience}
                                onChange={(e) => setData("audience", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                            >
                                <option value="all">Semua Tenant</option>
                                <option value="active">Hanya Tenant Aktif</option>
                                <option value="expiring">Tenant Hampir Expired (≤ 7 Hari)</option>
                                <option value="plan">Berdasarkan Paket Tertentu</option>
                                <option value="tenant">Tenant Spesifik</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Notifikasi</label>
                            <select
                                value={data.type}
                                onChange={(e) => setData("type", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                            >
                                <option value="info">Info</option>
                                <option value="success">Sukses / Promo</option>
                                <option value="warning">Peringatan / Maintenance</option>
                                <option value="error">Penting / Urgent</option>
                            </select>
                        </div>
                    </div>

                    {data.audience === "plan" && (
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Paket</label>
                            <select value={data.plan_id} onChange={(e) => setData("plan_id", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white" required>
                                <option value="">-- Pilih Paket --</option>
                                {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                    )}

                    {data.audience === "tenant" && (
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Tenant</label>
                            <select value={data.tenant_id} onChange={(e) => setData("tenant_id", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white" required>
                                <option value="">-- Pilih Tenant --</option>
                                {tenants.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Pesan</label>
                        <input
                            type="text"
                            value={data.title}
                            onChange={(e) => setData("title", e.target.value)}
                            placeholder="Contoh: Update Fitur KDS & Promo Perpanjangan"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                            required
                        />
                        {errors.title && <p className="text-xs text-rose-600 mt-1">{errors.title}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
                        <textarea
                            rows={4}
                            value={data.message}
                            onChange={(e) => setData("message", e.target.value)}
                            placeholder="Tulis pengumuman untuk tenant..."
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Link Tujuan (Opsional)</label>
                        <input
                            type="text"
                            value={data.url}
                            onChange={(e) => setData("url", e.target.value)}
                            placeholder="/billing atau https://..."
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                        />
                    </div>

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
                        >
                            <Send className="w-4 h-4" />
                            {processing ? "Mengirim..." : "Kirim Broadcast"}
                        </button>
                    </div>
                </form>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                        <History className="w-4 h-4 text-indigo-600" />
                        <h2 className="text-sm font-bold text-slate-900">Riwayat Broadcast</h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {recentBroadcasts.length > 0 ? (
                            recentBroadcasts.map((b) => (
                                <div key={b.id} className="p-4">
                                    <p className="text-xs font-semibold text-slate-800">{b.description}</p>
                                    <p className="text-[11px] text-slate-400 mt-1">{b.admin_name} · {new Date(b.created_at).toLocaleString("id-ID")}</p>
                                </div>
                            ))
                        ) : (
                            <div className="p-8 text-center text-slate-400 text-xs">
                                <Megaphone className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                                Belum ada riwayat broadcast.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </SaasAdminLayout>
    );
}
