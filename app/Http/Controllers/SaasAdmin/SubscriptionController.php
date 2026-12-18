<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\SaasAuditLog;
use App\Models\Subscription;
use App\Notifications\PlanUpgradedNotification;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class SubscriptionController extends Controller
{
    public function index()
    {
        $subscriptions = Subscription::with(["tenant", "plan", "invoices"])->latest()->get();
        return Inertia::render("SaasAdmin/Subscriptions/Index", [
            "subscriptions" => $subscriptions,
        ]);
    }

    public function show($id)
    {
        $subscription = Subscription::with(["tenant", "plan", "invoices"])->findOrFail($id);
        return Inertia::render("SaasAdmin/Subscriptions/Show", [
            "subscription" => $subscription,
        ]);
    }

    public function reject($id)
    {
        $subscription = Subscription::with(["tenant", "plan"])->findOrFail($id);

        if ($subscription->status !== "pending") {
            return redirect()->back()->with("error", "Hanya langganan berstatus pending yang bisa di-reject.");
        }

        $tenant = $subscription->tenant;
        $subscription->update(["status" => "cancelled"]);

        Invoice::where("subscription_id", $subscription->id)
            ->whereIn("status", ["unpaid", "pending"])
            ->update(["status" => "cancelled"]);

        if ($tenant) {
            $tenant->run(function () use ($subscription) {
                $users = \App\Models\User::all();
                if ($users->count() > 0) {
                    Notification::send($users, new PlanUpgradedNotification("DITOLAK - " . ($subscription->plan?->name ?? "")));
                }
            });
        }

        SaasAuditLog::record(
            "subscription.reject",
            "Menolak langganan #{$subscription->id} milik tenant " . ($tenant?->name ?? $subscription->tenant_id),
            "subscription",
            (string) $subscription->id
        );

        return redirect()->back()->with("success", "Langganan berhasil ditolak (dibatalkan).");
    }

    public function approve($id)
    {
        $subscription = Subscription::with(["tenant", "plan"])->findOrFail($id);

        if ($subscription->status !== "pending") {
            return redirect()->back()->with("error", "Hanya langganan berstatus pending yang bisa di-approve.");
        }

        $tenant = $subscription->tenant;

        if ($tenant) {
            $tenant->subscriptions()
                ->where("id", "!=", $subscription->id)
                ->where("status", "active")
                ->update(["status" => "cancelled"]);
        }

        $subscription->update([
            "status" => "active",
            "started_at" => now(),
        ]);

        Invoice::where("subscription_id", $subscription->id)
            ->whereIn("status", ["unpaid", "pending"])
            ->update([
                "status" => "paid",
                "paid_at" => now(),
            ]);

        if ($tenant) {
            $tenant->run(function () use ($subscription) {
                $users = \App\Models\User::all();
                if ($users->count() > 0) {
                    Notification::send($users, new PlanUpgradedNotification($subscription->plan?->name ?? "Pro"));
                }
            });
        }

        SaasAuditLog::record(
            "subscription.approve",
            "Menyetujui langganan #{$subscription->id} (paket " . ($subscription->plan?->name ?? "-") . ") milik tenant " . ($tenant?->name ?? $subscription->tenant_id),
            "subscription",
            (string) $subscription->id
        );

        return redirect()->back()->with("success", "Langganan berhasil diaktifkan dan notifikasi telah dikirim ke toko.");
    }
}
