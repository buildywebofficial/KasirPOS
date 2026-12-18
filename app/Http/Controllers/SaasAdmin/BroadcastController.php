<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\SaasAuditLog;
use App\Models\Tenant;
use App\Notifications\SystemBroadcastNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class BroadcastController extends Controller
{
    public function index()
    {
        return Inertia::render("SaasAdmin/Broadcast/Index", [
            "plans" => Plan::orderBy("price_monthly")->get(["id", "name"]),
            "tenants" => Tenant::orderBy("name")->get(["id", "name", "is_active"]),
            "recentBroadcasts" => SaasAuditLog::where("action", "broadcast.send")->latest()->take(10)->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            "title" => "required|string|max:255",
            "message" => "required|string",
            "type" => "required|in:info,success,warning,error",
            "url" => "nullable|string|max:255",
            "audience" => "nullable|in:all,active,expiring,plan,tenant",
            "plan_id" => "nullable|exists:plans,id",
            "tenant_id" => "nullable|exists:tenants,id",
        ]);

        $audience = $validated["audience"] ?? "all";
        $query = Tenant::query();

        if ($audience === "active") {
            $query->where("is_active", true);
        } elseif ($audience === "expiring") {
            $query->whereHas("currentSubscription", function ($q) {
                $q->where("status", "active")
                  ->whereNotNull("expires_at")
                  ->whereBetween("expires_at", [now(), now()->addDays(7)]);
            });
        } elseif ($audience === "plan" && !empty($validated["plan_id"])) {
            $query->whereHas("currentSubscription", fn ($q) => $q->where("plan_id", $validated["plan_id"]));
        } elseif ($audience === "tenant" && !empty($validated["tenant_id"])) {
            $query->where("id", $validated["tenant_id"]);
        }

        $tenants = $query->get();
        $broadcastCount = 0;

        foreach ($tenants as $tenant) {
            try {
                $tenant->run(function () use ($validated, &$broadcastCount) {
                    $users = \App\Models\User::all();
                    if ($users->count() > 0) {
                        Notification::send($users, new SystemBroadcastNotification(
                            $validated["title"],
                            $validated["message"],
                            $validated["type"],
                            $validated["url"] ?? null
                        ));
                        $broadcastCount++;
                    }
                });
            } catch (\Throwable $e) {
                continue;
            }
        }

        SaasAuditLog::record(
            "broadcast.send",
            "Mengirim broadcast \"{$validated["title"]}\" ke {$broadcastCount} tenant (target: {$audience})",
            "broadcast",
            $audience,
            ["type" => $validated["type"], "count" => $broadcastCount]
        );

        return redirect()->back()->with("success", "Pesan siaran berhasil dikirim ke {$broadcastCount} tenant.");
    }
}
