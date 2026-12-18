import { Head, Link, useForm } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { ArrowLeft, Store } from "lucide-react";

export default function TenantCreate({ plans = [], centralDomain = "buildypos.store" }) {
    const { data, setData, post, processing, errors } = useForm({
        id: "",
        name: "",
        email: "",
        password: "",
        plan_id: plans[0]?.id || "",
        duration_days: 30,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route("admin.tenants.store"));
    };

    return (
        <SaasAdminLayout>
            <Head title="Buat Tenant Baru" />

            <Link href={route("admin.tenants.index")} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-4">
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar Tenant
            </Link>

            <div className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Store className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Buat Tenant Baru</h1>
                        <p className="text-xs text-slate-500">Database, akun owner, akun kasir, dan paket awal akan dibuat otomatis.</p>
                    </div>
                </div>

                <form onSubmit={submit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Toko</label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData("name", e.target.value)}
                                placeholder="Contoh: Kopi Nusantara"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                                required
                            />
                            {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Subdomain / ID</label>
                            <div className="flex items-center">
                                <input
                                    type="text"
                                    value={data.id}
                                    onChange={(e) => setData("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                                    placeholder="kopinusantara"
                                    className="w-full rounded-l-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                                    required
                                />
                                <span className="px-3 py-2.5 bg-slate-100 border border-l-0 border-slate-200 rounded-r-xl text-xs text-slate-500 whitespace-nowrap">
                                    .{centralDomain}
                                </span>
                            </div>
                            {errors.id && <p className="text-xs text-rose-600 mt-1">{errors.id}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Owner</label>
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData("email", e.target.value)}
                                placeholder="owner@toko.com"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                                required
                            />
                            {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Password Owner (Opsional)</label>
                            <input
                                type="text"
                                value={data.password}
                                onChange={(e) => setData("password", e.target.value)}
                                placeholder="Kosongkan untuk auto-generate"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                            />
                            {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Paket Awal</label>
                            <select
                                value={data.plan_id}
                                onChange={(e) => setData("plan_id", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
                            >
                                {plans.map((p) => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi Aktif (Hari, 0 = Selamanya)</label>
                            <input
                                type="number"
                                min="0"
                                value={data.duration_days}
                                onChange={(e) => setData("duration_days", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <Link href={route("admin.tenants.index")} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
                        >
                            {processing ? "Membuat Tenant..." : "Buat Tenant"}
                        </button>
                    </div>
                </form>
            </div>
        </SaasAdminLayout>
    );
}
