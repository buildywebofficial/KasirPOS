import { useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { Modal } from "@/Components/UI";
import { Plus, Ticket, Trash2, Power, Pencil } from "lucide-react";

const fmtRp = (n) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n || 0));

export default function CouponsIndex({ coupons = [], plans = [] }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);

    const { data, setData, post, put, processing, reset, errors } = useForm({
        code: "",
        name: "",
        type: "percent",
        value: 10,
        max_uses: "",
        min_amount: 0,
        expires_at: "",
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        reset();
        setOpen(true);
    };

    const openEdit = (c) => {
        setEditing(c);
        setData({
            code: c.code,
            name: c.name,
            type: c.type,
            value: c.value,
            max_uses: c.max_uses ?? "",
            min_amount: c.min_amount ?? 0,
            expires_at: c.expires_at ? c.expires_at.slice(0, 10) : "",
            is_active: !!c.is_active,
        });
        setOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            put(route("admin.coupons.update", editing.id), { onSuccess: () => setOpen(false) });
        } else {
            post(route("admin.coupons.store"), { onSuccess: () => setOpen(false) });
        }
    };

    return (
        <SaasAdminLayout>
            <Head title="Kupon & Promo SaaS" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Kupon & Kode Promo SaaS</h1>
                    <p className="text-sm text-slate-500 mt-1">Kelola kode diskon persentase maupun nominal untuk pendaftaran & upgrade paket tenant.</p>
                </div>
                <button
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
                >
                    <Plus className="w-4 h-4" /> Buat Kupon
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200/80 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="py-3.5 px-5">Kode & Nama</th>
                                <th className="py-3.5 px-4">Diskon</th>
                                <th className="py-3.5 px-4">Pemakaian</th>
                                <th className="py-3.5 px-4">Berlaku Hingga</th>
                                <th className="py-3.5 px-4">Status</th>
                                <th className="py-3.5 px-5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {coupons.length > 0 ? (
                                coupons.map((c) => (
                                    <tr key={c.id} className="hover:bg-slate-50/70">
                                        <td className="py-4 px-5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                                    <Ticket className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <p className="font-mono font-bold text-slate-900">{c.code}</p>
                                                    <p className="text-xs text-slate-500">{c.name}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-4 font-semibold text-indigo-700">
                                            {c.type === "percent" ? `${Number(c.value)}%` : fmtRp(c.value)}
                                        </td>
                                        <td className="py-4 px-4 text-slate-600">
                                            {c.used_count} / {c.max_uses ?? "∞"}
                                        </td>
                                        <td className="py-4 px-4 text-xs text-slate-500">
                                            {c.expires_at ? new Date(c.expires_at).toLocaleDateString("id-ID") : "Tanpa batas"}
                                        </td>
                                        <td className="py-4 px-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                c.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                                            }`}>
                                                {c.is_active ? "Aktif" : "Nonaktif"}
                                            </span>
                                        </td>
                                        <td className="py-4 px-5">
                                            <div className="flex justify-end gap-1.5">
                                                <button onClick={() => router.post(route("admin.coupons.toggle", c.id))} title="Toggle Aktif" className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50">
                                                    <Power className="w-4 h-4" />
                                                </button>
                                                <button onClick={() => openEdit(c)} title="Edit" className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50">
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Hapus kupon ${c.code}?`)) router.delete(route("admin.coupons.destroy", c.id));
                                                    }}
                                                    title="Hapus"
                                                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-slate-400 text-sm">Belum ada kupon promo.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal show={open} onClose={() => setOpen(false)} title={editing ? `Edit Kupon ${editing.code}` : "Buat Kupon Promo Baru"}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Kupon</label>
                            <input
                                type="text"
                                value={data.code}
                                onChange={(e) => setData("code", e.target.value.toUpperCase())}
                                placeholder="LAUNCH50"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono uppercase"
                                required
                            />
                            {errors.code && <p className="text-xs text-rose-600 mt-1">{errors.code}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Promo</label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData("name", e.target.value)}
                                placeholder="Diskon Launching"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Diskon</label>
                            <select value={data.type} onChange={(e) => setData("type", e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white">
                                <option value="percent">Persentase (%)</option>
                                <option value="fixed">Nominal Tetap (Rp)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Nilai Diskon</label>
                            <input
                                type="number"
                                min="0"
                                value={data.value}
                                onChange={(e) => setData("value", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Maks. Pemakaian (Opsional)</label>
                            <input
                                type="number"
                                min="1"
                                value={data.max_uses}
                                onChange={(e) => setData("max_uses", e.target.value)}
                                placeholder="Tak terbatas"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Kadaluarsa (Opsional)</label>
                            <input
                                type="date"
                                value={data.expires_at}
                                onChange={(e) => setData("expires_at", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Batal</button>
                        <button type="submit" disabled={processing} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
                            {processing ? "Menyimpan..." : "Simpan Kupon"}
                        </button>
                    </div>
                </form>
            </Modal>
        </SaasAdminLayout>
    );
}
