<?php

namespace App\Traits;

use App\Models\SaasSetting;
use Carbon\Carbon;

trait ChecksTenantLimits
{
    /**
     * Check if a specific limit is reached for the current tenant.
     * Uses activeSubscription() so a pending upgrade never blocks an active tenant.
     */
    public function hasReachedLimit(string $limitKey, int $currentCount): bool
    {
        $tenant = tenant();
        if (!$tenant) {
            return false;
        }

        $subscription = $tenant->activeSubscription()->with("plan")->first();
        if (!$subscription || $subscription->status !== "active" || !$subscription->plan) {
            return true;
        }

        // Real-time expiry check with grace period
        if ($subscription->expires_at !== null) {
            $graceDays = (int) (SaasSetting::on("mysql")->where("key", "grace_period_days")->value("value") ?? 3);
            if (now()->gt(Carbon::parse($subscription->expires_at)->addDays(max(0, $graceDays)))) {
                return true;
            }
        }

        $limits = $subscription->plan->limits ?? [];
        if (!isset($limits[$limitKey])) {
            return false;
        }

        if ((int) $limits[$limitKey] === -1) {
            return false;
        }

        return $currentCount >= (int) $limits[$limitKey];
    }

    public function authorizeLimit(string $limitKey, int $currentCount, string $entityName = "item")
    {
        if ($this->hasReachedLimit($limitKey, $currentCount)) {
            abort(403, "Paket berlangganan Anda sudah mencapai batas maksimal untuk {$entityName}. Silakan Upgrade Paket.");
        }
    }
}
