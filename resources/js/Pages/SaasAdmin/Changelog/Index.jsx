import AppLayout from '@/Layouts/SaasAdminLayout';
import { Head } from '@inertiajs/react';
import { Shield, Wrench, Smartphone, Rocket, Calendar, ArrowRight, ScrollText } from 'lucide-react';

const iconMap = {
    Shield: Shield,
    Wrench: Wrench,
    Smartphone: Smartphone,
    Rocket: Rocket,
};

export default function ChangelogIndex({ changelogs }) {
    return (
        <AppLayout title="Changelog">
            <Head title="Changelog" />

            <div className="max-w-3xl mx-auto space-y-12">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ScrollText className="w-6 h-6 text-blue-500" />
                        Changelog
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">Riwayat update dan perubahan sistem BuildyPOS.</p>
                </div>

                {changelogs.map((log, idx) => (
                    <div key={idx} className="relative">
                        {/* Timeline connector */}
                        {idx < changelogs.length - 1 && (
                            <div className="absolute left-5 top-14 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 to-transparent" />
                        )}
                        
                        <div className="flex gap-4">
                            {/* Version badge */}
                            <div className="shrink-0 relative z-10">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 flex items-center justify-center shadow-md shadow-blue-200">
                                    <Calendar className="w-4 h-4 text-white" />
                                </div>
                            </div>

                            <div className="flex-1 min-w-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                {/* Header */}
                                <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-50 to-white">
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-bold tracking-wide">
                                                {log.version}
                                            </span>
                                            <h3 className="font-bold text-gray-900 text-lg">{log.title}</h3>
                                        </div>
                                        <span className="text-xs text-gray-400 font-medium">{log.date}</span>
                                    </div>
                                </div>

                                {/* Sections */}
                                <div className="px-6 py-4 space-y-5">
                                    {log.sections.map((section, si) => {
                                        const IconComp = section.icon && iconMap[section.icon] ? iconMap[section.icon] : null;
                                        return (
                                            <div key={si}>
                                                <h4 className="text-sm font-bold text-gray-700 mb-2.5 flex items-center gap-2">
                                                    {IconComp && <IconComp className="w-4 h-4 text-blue-500" />}
                                                    {section.label}
                                                </h4>
                                                <ul className="space-y-1.5">
                                                    {section.items.map((item, ii) => (
                                                        <li key={ii} className="flex items-start gap-2 text-sm text-gray-600 pl-1">
                                                            <ArrowRight className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
                                                            <span>{item}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
