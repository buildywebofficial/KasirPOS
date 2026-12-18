<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\SaasAuditLog;
use App\Models\SaasCoupon;
use App\Models\Subscription;
use App\Notifications\PlanUpgradedNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class SubscriptionActivationService
{
    /**
     * Atomically activate a pending subscription and mark its invoice(s) as paid.
     * Prevents double activation via row-level locking (lockForUpdate) inside a DB transaction.
     * Recalculates expires_at from payment/approval time (with remaining-days carry-over for same-plan renewal).
     *
     * @return array{activated: bool, subscription: ?Subscription, message: string}
     */
    public function activate(int $subscriptionId, string $source = "admin"): array
    {
        $result = DB::connection("mysql")->transaction(function () use ($subscriptionId, $source) {
            $subscription = Subscription::on("mysql")
                ->with(["tenant", "plan"])
                ->where("id", $subscriptionId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($subscription->status === "active") {
                return [
                    "activated" => false,
                    "subscription" => $subscription,
                    "message" => "Langganan sudah aktif sebelumnya (idempotent).",
                ];
            }

            if ($subscription->status !== "pending") {
                return [
                    "activated" => false,
                    "subscription" => $subscription,
                    "message" => "Hanya langganan berstatus pending yang bisa diaktifkan.",
                ];
            }

            $tenant = $subscription->tenant;
            $durationMonths = $subscription->is_yearly ? 12 : 1;
            $baseDate = now();

            if ($tenant) {
                // Lock tenant active subscriptions to avoid race condition
                $oldActives = Subscription::on("mysql")
                    ->where("tenant_id", $tenant->id)
                    ->where("id", "!=", $subscription->id)
                    ->where("status", "active")
                    ->lockForUpdate()
                    ->get();

                // Carry over remaining days if renewing the exact same plan before expiry
                foreach ($oldActives as $old) {
                    if ($old->plan_id === $subscription->plan_id && $old->expires_at && Carbon::parse($old->expires_at)->isFuture()) {
                        $baseDate = Carbon::parse($old->expires_at);
                    }
                    $old->update(["status" => "cancelled"]);
                }
            }

            $plan = $subscription->plan;
            $isFreePlan = $plan && (float) $plan->price_monthly <= 0 && (float) $plan->price_yearly <= 0;

            $subscription->update([
                "status" => "active",
                "started_at" => now(),
                "expires_at" => $isFreePlan ? null : $baseDate->copy()->addMonths($durationMonths),
            ]);

            // Lock & mark related invoices paid + increment coupon usage once
            $invoices = Invoice::on("mysql")
                ->where("subscription_id", $subscription->id)
                ->whereIn("status", ["unpaid", "pending"])
                ->lockForUpdate()
                ->get();

            foreach ($invoices as $inv) {
                $inv->update([
                    "status" => "paid",
                    "paid_at" => now(),
                ]);

                if (!empty($inv->coupon_code)) {
                    SaasCoupon::on("mysql")
                        ->where("code", $inv->coupon_code)
                        ->increment("used_count");
                }
            }

            SaasAuditLog::record(
                "subscription.approve",
                "Mengaktifkan langganan #{$subscription->id} (paket " . ($plan?->name ?? "-") . ", via {$source}) milik tenant " . ($tenant?->name ?? $subscription->tenant_id) . ($subscription->expires_at ? " hingga " . $subscription->expires_at->format("d M Y") : ""),
                "subscription",
                (string) $subscription->id
            );

            return [
                "activated" => true,
                "subscription" => $subscription->fresh(["tenant", "plan"]),
                "message" => "Langganan berhasil diaktifkan.",
            ];
        });

        // Send notification outside the central DB transaction
        if ($result["activated"] && $result["subscription"]?->tenant) {
            try {
                $sub = $result["subscription"];
                $sub->tenant->run(function () use ($sub) {
                    $users = \App\Models\User::all();
                    if ($users->count() > 0) {
                        Notification::send($users, new PlanUpgradedNotification($sub->plan?->name ?? "Pro"));
                    }
                });
            } catch (\Throwable $e) {
                // Do not fail activation if notification fails
            }
        }

        return $result;
    }
}
