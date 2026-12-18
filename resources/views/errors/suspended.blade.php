<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Toko Ditangguhkan — BuildyPOS</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
    <div class="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl">
        <div class="w-16 h-16 mx-auto mb-5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <svg class="w-8 h-8 text-red-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
        </div>
        <span class="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase rounded-full bg-red-500/10 text-red-400 mb-3">Akses Ditangguhkan</span>
        <h1 class="text-2xl font-bold text-white mb-2">{{ $tenant->name ?? "Toko Anda" }}</h1>
        <p class="text-sm text-slate-400 leading-relaxed mb-6">{{ $reason }}</p>
        <div class="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 text-xs text-slate-300 mb-6">
            Silakan hubungi tim support <strong>BuildyPOS</strong> untuk informasi reaktivasi atau perpanjangan langganan.
        </div>
        <a href="https://{{ env("CENTRAL_DOMAIN", "buildypos.store") }}" class="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition">
            Kembali ke BuildyPOS
        </a>
    </div>
</body>
</html>
