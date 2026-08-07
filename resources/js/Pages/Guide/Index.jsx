import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { BookOpen } from 'lucide-react';

export default function GuideIndex({ guide }) {
    const hasGuide = guide && guide.trim() !== '' && guide.trim() !== '<p></p>';

    return (
        <AppLayout title="Panduan">
            <Head title="Panduan" />

            <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                        <BookOpen className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Panduan Penggunaan</h1>
                        <p className="text-sm text-slate-500">Panduan penggunaan aplikasi sesuai paket langganan Anda.</p>
                    </div>
                </div>

                <div className="bg-white/80 backdrop-blur-sm border border-slate-200/60 rounded-2xl shadow-[0_2px_20px_rgba(0,0,0,0.02)] p-6 sm:p-8">
                    {hasGuide ? (
                        <div
                            className="guide-content"
                            dangerouslySetInnerHTML={{ __html: guide }}
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <div className="p-4 bg-slate-100 text-slate-400 rounded-2xl mb-4">
                                <BookOpen className="w-10 h-10" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-700">Panduan belum tersedia</h3>
                            <p className="text-sm text-slate-500 mt-1 max-w-sm">
                                Belum ada panduan yang disediakan untuk paket langganan Anda saat ini.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Styling konten guide (pengganti @tailwindcss/typography) */}
            <style>{`
                .guide-content { color: #334155; font-size: 0.925rem; line-height: 1.7; }
                .guide-content h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 1.25rem 0 0.75rem; }
                .guide-content h2 { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 1.1rem 0 0.6rem; }
                .guide-content h3 { font-size: 1.1rem; font-weight: 600; color: #1e293b; margin: 1rem 0 0.5rem; }
                .guide-content p { margin: 0.6rem 0; }
                .guide-content ul { list-style: disc; padding-left: 1.5rem; margin: 0.6rem 0; }
                .guide-content ol { list-style: decimal; padding-left: 1.5rem; margin: 0.6rem 0; }
                .guide-content li { margin: 0.25rem 0; }
                .guide-content a { color: #2563eb; text-decoration: underline; }
                .guide-content blockquote { border-left: 4px solid #e2e8f0; padding-left: 1rem; color: #64748b; font-style: italic; margin: 0.8rem 0; }
                .guide-content img { max-width: 100%; height: auto; border-radius: 0.75rem; margin: 0.8rem 0; }
                .guide-content strong { font-weight: 700; color: #0f172a; }
                .guide-content code { background: #f1f5f9; padding: 0.1rem 0.35rem; border-radius: 0.35rem; font-size: 0.85em; }
                .guide-content pre { background: #0f172a; color: #e2e8f0; padding: 1rem; border-radius: 0.75rem; overflow-x: auto; margin: 0.8rem 0; }
                .guide-content pre code { background: transparent; padding: 0; color: inherit; }
                .guide-content hr { border: none; border-top: 1px solid #e2e8f0; margin: 1.25rem 0; }
            `}</style>
        </AppLayout>
    );
}
