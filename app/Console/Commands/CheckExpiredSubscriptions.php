<?php

namespace App\Console\Commands;

use App\Models\Plan;
use App\Models\SaasAuditLog;
use App\Models\SaasSetting;
use App\Models\Subscription;
use App\Notifications\SystemBroadcastNotification;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;

class CheckExpiredSubscriptions extends Command
{
    protected $signature = "saas:check-expired";
    protected $description = "Send idempotent expiry reminders (H-7, H-3) and enforce expired SaaS subscriptions after grace period";

    public function handle()
    {
        $this->info("Starting SaaS Subscription Expiry Check...");

        // 1. Send idempotent H-7 and H-3 reminder notifications (at most once per subscription per milestone)
        foreach ([7, 3] as $daysLeft) {
            $targetStart = Carbon::now()->addDays($daysLeft)->startOfDay();
            $targetEnd = Carbon::now()->addDays($daysLeft)->endOfDay();

            $expiring = Subscription::with(["tenant", "plan"])
                ->where("status", "active")
                ->whereNotNull("expires_at")
                ->whereBetween("expires_at", [$targetStart, $targetEnd])
                ->get();

            foreach ($expiring as $sub) {
                if (!$sub->tenant) continue;

                $cacheKey = "saas:expiry_reminder:{$sub->id}:d{$daysLeft}:" . now()->toDateString();
                if (!Cache::add($cacheKey, true, now()->addDays(2))) {
                    continue; // Already sent today
                }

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
        $gracePeriodDays = max(0, (int) SaasSetting::getVal("grace_period_days", "3"));
        $suspendAction = SaasSetting::getVal("suspend_action", "suspend");
        $expiredDate = Carbon::now()->subDays($gracePeriodDays);

        $subscriptions = Subscription::with(["tenant", "plan"])
            ->where("status", "active")
            ->whereNotNull("expires_at")
            ->where("expires_at", "<=", $expiredDate)
            ->get();

        foreach ($subscriptions as $subscription) {
            $oldPlanName = $subscription->plan?->name ?? "Berbayar";

            if ($suspendAction === "downgrade") {
                $freePlan = Plan::where("price_monthly", 0)->first();
                if ($freePlan) {
                    $subscription->update(["status" => "cancelled"]);
                    Subscription::create([
                        "tenant_id" => $subscription->tenant_id,
                        "plan_id" => $freePlan->id,
                        "status" => "active",
                        "is_yearly" => false,
                        "started_at" => now(),
                        "expires_at" => null,
                    ]);

                    SaasAuditLog::record(
                        "subscription.auto_downgrade",
                        "Auto-downgrade tenant {$subscription->tenant_id} dari {$oldPlanName} ke {$freePlan->name} setelah masa tenggang {$gracePeriodDays} hari",
                        "tenant",
                        $subscription->tenant_id
                    );

                    if ($subscription->tenant) {
                        try {
                            $subscription->tenant->run(function () use ($oldPlanName, $freePlan) {
                                $admins = \App\Models\User::whereHas("role", fn ($q) => $q->where("name", "admin"))->get();
                                if ($admins->isNotEmpty()) {
                                    Notification::send($admins, new SystemBroadcastNotification(
                                        "Paket Otomatis Diturunkan ke {$freePlan->name}",
                                        "Masa aktif paket {$oldPlanName} Anda telah habis melewati masa tenggang. Akun Anda otomatis diturunkan ke {$freePlan->name}. Silakan upgrade kembali kapan saja di halaman Billing.",
                                        "warning",
                                        "/billing"
                                    ));
                                }
                            });
                        } catch (\Throwable $e) {
                        }
                    }

                    $this->line("Downgraded tenant {$subscription->tenant_id} to {$freePlan->name}.");
                    continue;
                }
            }

            $subscription->update(["status" => "expired"]);
            SaasAuditLog::record(
                "subscription.auto_expire",
                "Langganan tenant {$subscription->tenant_id} ({$oldPlanName}) otomatis expired setelah masa tenggang {$gracePeriodDays} hari",
                "tenant",
                $subscription->tenant_id
            );

            if ($subscription->tenant) {
                try {
                    $subscription->tenant->run(function () use ($oldPlanName) {
                        $admins = \App\Models\User::whereHas("role", fn ($q) => $q->where("name", "admin"))->get();
                        if ($admins->isNotEmpty()) {
                            Notification::send($admins, new SystemBroadcastNotification(
                                "Masa Aktif Langganan Berakhir",
                                "Langganan paket {$oldPlanName} Anda telah berakhir. Silakan lakukan perpanjangan di halaman Billing untuk mengaktifkan kembali seluruh fitur.",
                                "error",
                                "/billing"
                            ));
                        }
                    });
                } catch (\Throwable $e) {
                }
            }

            $this->line("Expired tenant {$subscription->tenant_id}.");
        }

        $this->info("SaaS Subscription Expiry Check completed!");
    }
}
