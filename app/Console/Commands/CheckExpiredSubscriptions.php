<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Subscription;
use App\Models\SaasSetting;
use App\Models\SaasAuditLog;
use App\Models\Plan;
use App\Notifications\SystemBroadcastNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\Notification;

class CheckExpiredSubscriptions extends Command
{
    protected $signature = "saas:check-expired";
    protected $description = "Send expiry reminders (H-7, H-3) and enforce expired SaaS subscriptions after grace period";

    public function handle()
    {
        $this->info("Starting SaaS Subscription Expiry Check...");

        // 1. Send H-7 and H-3 reminder notifications
        foreach ([7, 3] as $daysLeft) {
            $targetStart = Carbon::now()->addDays($daysLeft)->startOfDay();
            $targetEnd = Carbon::now()->addDays($daysLeft)->endOfDay();

            $expiring = Subscription::with(["tenant", "plan"])
                ->where("status", "active")
                ->whereBetween("expires_at", [$targetStart, $targetEnd])
                ->get();

            foreach ($expiring as $sub) {
                if (!$sub->tenant) continue;
                try {
                    $sub->tenant->run(function () use ($sub, $daysLeft) {
                        $admins = \App\Models\User::whereHas("role", fn ($q) => $q->where("name", "admin"))->get();
                        if ($admins->isNotEmpty()) {
                            Notification::send($admins, new SystemBroadcastNotification(
                                "Pengingat Masa Aktif Paket ({$daysLeft} Hari Lagi)",
                                "Langganan paket {$sub->plan?->name} Anda akan berakhir pada " . $sub->expires_at->format("d M Y") . ". Segera lakukan perpanjangan agar layanan tetap aktif.",
                                "warning",
                                "/billing"
                            ));
                        }
                    });
                    $this->line("Sent H-{$daysLeft} reminder to {$sub->tenant_id}.");
                } catch (\Throwable $e) {
                    $this->warn("Failed to notify {$sub->tenant_id}: " . $e->getMessage());
                }
            }
        }

        // 2. Enforce expiration after grace period
        $gracePeriodDays = (int) SaasSetting::getVal("grace_period_days", "3");
        $suspendAction = SaasSetting::getVal("suspend_action", "suspend");
        $expiredDate = Carbon::now()->subDays($gracePeriodDays);

        $subscriptions = Subscription::with("tenant")
            ->where("status", "active")
            ->whereNotNull("expires_at")
            ->where("expires_at", "<=", $expiredDate)
            ->get();

        foreach ($subscriptions as $subscription) {
            if ($suspendAction === "downgrade") {
                $freePlan = Plan::where("price_monthly", 0)->first();
                if ($freePlan) {
                    $subscription->update(["status" => "cancelled"]);
                    Subscription::create([
                        "tenant_id" => $subscription->tenant_id,
                        "plan_id" => $freePlan->id,
                        "status" => "active",
                        "started_at" => now(),
                        "expires_at" => null,
                    ]);
                    SaasAuditLog::record("subscription.auto_downgrade", "Auto-downgrade tenant {$subscription->tenant_id} ke Free Plan", "tenant", $subscription->tenant_id);
                    continue;
                }
            }

            $subscription->update(["status" => "expired"]);
            SaasAuditLog::record("subscription.auto_expire", "Langganan tenant {$subscription->tenant_id} otomatis expired setelah masa tenggang {$gracePeriodDays} hari", "tenant", $subscription->tenant_id);
        }

        $this->info("SaaS Subscription Expiry Check completed!");
    }
}
