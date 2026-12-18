import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import SaasAdminLayout from "@/Layouts/SaasAdminLayout";
import { Search, ShieldCheck } from "lucide-react";

export default function AuditLogsIndex({ logs, actions = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || "");
    const [action, setAction] = useState(filters.action || "all");

    const apply = (ov = {}) => {
        router.get(route("admin.audit-logs.index"), { search, action, ...ov }, { preserveState: true, replace: true });
    };

    return (
        <SaasAdminLayout>
            <Head title="SaaS Audit Logs" />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">SaaS Audit Logs</h1>
                <p className="text-sm text-slate-500 mt-1">Rekam jejak seluruh aksi administratif pada tenant, langganan, kupon, dan broadcast.</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 shadow-sm flex flex-col sm:flex-row gap-3">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        apply();
                    }}
                    className="relative flex-1"
                >
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari deskripsi, admin, atau ID tenant..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                </form>

                <select
                    value={action}
                    onChange={(e) => {
                        setAction(e.target.value);
                        apply({ action: e.target.value });
                    }}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white"
                >
                    <option value="all">Semua Aksi</option>
                    {actions.map((a) => (
                        <option key={a} value={a}>{a}</option>
                    ))}
                </select>

                <button onClick={() => apply()} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold">
                    Filter
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200/80 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="py-3.5 px-5">Waktu</th>
                                <th className="py-3.5 px-4">Admin</th>
                                <th className="py-3.5 px-4">Aksi</th>
                                <th className="py-3.5 px-4">Deskripsi</th>
                                <th className="py-3.5 px-5">IP</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {(logs?.data || []).length > 0 ? (
                                logs.data.map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50/70">
                                        <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                                            {new Date(log.created_at).toLocaleString("id-ID")}
                                        </td>
                                        <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">{log.admin_name}</td>
                                        <td className="py-3.5 px-4">
                                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs">{log.action}</span>
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-700">{log.description}</td>
                                        <td className="py-3.5 px-5 font-mono text-xs text-slate-400">{log.ip_address || "-"}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="py-12 text-center text-slate-400 text-sm">
                                        <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                                        Belum ada audit log tercatat.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {logs?.links?.length > 3 && (
                    <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap gap-1 justify-end">
                        {logs.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || "#"}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                    link.active ? "bg-indigo-600 text-white" : link.url ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "text-slate-300 pointer-events-none"
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </SaasAdminLayout>
    );
}
