<?php

namespace App\Http\Middleware;

use App\Models\SaasFeature;
use App\Models\SaasSetting;
use Carbon\Carbon;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckSaaSFeature
{
    public function handle(Request $request, Closure $next, string $featureKey): Response
    {
        $feature = SaasFeature::on("mysql")->where("key", $featureKey)->first();

        if (!$feature) {
            return abort(404, "Fitur tidak ditemukan.");
        }

        if ($feature->status === "maintenance") {
            return abort(503, "Fitur sedang dalam pemeliharaan (Maintenance Mode).");
        }

        if ($feature->status === "inactive") {
            return abort(403, "Fitur ini sedang dinonaktifkan secara global.");
        }

        $tenant = tenant();
        if ($tenant) {
            $subscription = $tenant->activeSubscription()->with("plan")->first();

            if (!$subscription || $subscription->status !== "active") {
                return abort(403, "Akses ditolak: Anda belum berlangganan atau masa aktif habis. Silakan perpanjang di halaman Billing.");
            }

            // Real-time expiry + grace period enforcement (independent of cron timing)
            if ($subscription->expires_at !== null) {
                $graceDays = (int) (SaasSetting::on("mysql")->where("key", "grace_period_days")->value("value") ?? 3);
                $cutoff = Carbon::parse($subscription->expires_at)->addDays(max(0, $graceDays));
                if (now()->gt($cutoff)) {
                    return abort(403, "Akses ditolak: Masa aktif langganan Anda telah berakhir (melewati masa tenggang). Silakan perpanjang paket di halaman Billing.");
                }
            }

            $plan = $subscription->plan;
            if (!$plan || !in_array($featureKey, $plan->features ?? [])) {
                $planName = $plan?->name ?? "Saat Ini";
                return abort(403, "Akses ditolak: Paket Anda ({$planName}) tidak mencakup fitur ini. Silakan Upgrade Paket.");
            }
        }

        return $next($request);
    }
}
