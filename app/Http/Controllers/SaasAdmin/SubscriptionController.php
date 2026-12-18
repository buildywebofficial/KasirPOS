<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\SaasAuditLog;
use App\Models\Subscription;
use App\Notifications\PlanUpgradedNotification;
use App\Services\SubscriptionActivationService;
use Illuminate\Support\Facades\DB;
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
        $rejected = DB::connection("mysql")->transaction(function () use ($id) {
            $subscription = Subscription::on("mysql")->with(["tenant", "plan"])->where("id", $id)->lockForUpdate()->firstOrFail();

            if ($subscription->status !== "pending") {
                return null;
            }

            $subscription->update(["status" => "cancelled"]);

            Invoice::on("mysql")
                ->where("subscription_id", $subscription->id)
                ->whereIn("status", ["unpaid", "pending"])
                ->update(["status" => "cancelled"]);

            SaasAuditLog::record(
                "subscription.reject",
                "Menolak langganan #{$subscription->id} milik tenant " . ($subscription->tenant?->name ?? $subscription->tenant_id),
                "subscription",
                (string) $subscription->id
            );

            return $subscription;
        });

        if (!$rejected) {
            return redirect()->back()->with("error", "Hanya langganan berstatus pending yang bisa di-reject.");
        }

        if ($rejected->tenant) {
            try {
                $rejected->tenant->run(function () use ($rejected) {
                    $users = \App\Models\User::all();
                    if ($users->count() > 0) {
                        Notification::send($users, new PlanUpgradedNotification("DITOLAK - " . ($rejected->plan?->name ?? "")));
                    }
                });
            } catch (\Throwable $e) {
            }
        }

        return redirect()->back()->with("success", "Langganan berhasil ditolak (dibatalkan).");
    }

    public function approve($id, SubscriptionActivationService $activationService)
    {
        $res = $activationService->activate((int) $id, "admin");

        if (!$res["activated"]) {
            return redirect()->back()->with("error", $res["message"]);
        }

        return redirect()->back()->with("success", "Langganan berhasil diaktifkan dan notifikasi telah dikirim ke toko.");
    }
}
