<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\SaasAuditLog;
use App\Models\SaasImpersonationToken;
use App\Models\Subscription;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TenantController extends Controller
{
    public function index(Request $request)
    {
        $query = Tenant::with(["domains", "currentSubscription.plan"]);

        if ($request->filled("search")) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where("id", "like", "%{$s}%")
                  ->orWhere("name", "like", "%{$s}%")
                  ->orWhere("email", "like", "%{$s}%");
            });
        }

        $status = $request->get("status", "all");
        if ($status === "active") {
            $query->where("is_active", true);
        } elseif ($status === "suspended") {
            $query->where("is_active", false);
        } elseif ($status === "expiring") {
            $query->whereHas("currentSubscription", function ($q) {
                $q->where("status", "active")
                  ->whereNotNull("expires_at")
                  ->whereBetween("expires_at", [now(), now()->addDays(7)]);
            });
        } elseif ($status === "expired") {
            $query->whereHas("currentSubscription", function ($q) {
                $q->where("status", "expired")
                  ->orWhere(function ($q2) {
                      $q2->whereNotNull("expires_at")->where("expires_at", "<", now());
                  });
            });
        }

        if ($request->filled("plan_id") && $request->plan_id !== "all") {
            $planId = $request->plan_id;
            $query->whereHas("currentSubscription", fn ($q) => $q->where("plan_id", $planId));
        }

        $tenants = $query->latest()->paginate(12)->withQueryString();
        $plans = Plan::orderBy("price_monthly")->get(["id", "name"]);

        $counts = [
            "all" => Tenant::count(),
            "active" => Tenant::where("is_active", true)->count(),
            "suspended" => Tenant::where("is_active", false)->count(),
            "expiring" => Subscription::where("status", "active")
                ->whereNotNull("expires_at")
                ->whereBetween("expires_at", [now(), now()->addDays(7)])
                ->count(),
        ];

        return Inertia::render("SaasAdmin/Tenants/Index", [
            "tenants" => $tenants,
            "plans" => $plans,
            "counts" => $counts,
            "filters" => $request->only(["search", "status", "plan_id"]),
            "centralDomain" => env("CENTRAL_DOMAIN", "buildypos.store"),
        ]);
    }

    public function show(Tenant $tenant)
    {
        $tenant->load(["domains", "currentSubscription.plan", "subscriptions.plan", "invoices" => fn ($q) => $q->latest()->take(15)]);
        $plans = Plan::orderBy("price_monthly")->get(["id", "name", "price_monthly", "price_yearly", "limits"]);

        // Safely gather live metrics from the tenant DB
        $metrics = [
            "users_count" => 0,
            "products_count" => 0,
            "warehouses_count" => 0,
            "customers_count" => 0,
            "sales_month_count" => 0,
            "sales_month_revenue" => 0,
            "sales_total_count" => 0,
            "db_status" => "healthy",
        ];

        try {
            $tenant->run(function () use (&$metrics) {
                $metrics["users_count"] = DB::table("users")->count();
                $metrics["products_count"] = DB::table("products")->count();
                $metrics["warehouses_count"] = DB::table("warehouses")->count();
                $metrics["customers_count"] = DB::table("customers")->count();
                $metrics["sales_total_count"] = DB::table("sales")->count();
                $metrics["sales_month_count"] = DB::table("sales")
                    ->whereMonth("created_at", now()->month)
                    ->whereYear("created_at", now()->year)
                    ->count();
                $metrics["sales_month_revenue"] = (float) DB::table("sales")
                    ->whereMonth("created_at", now()->month)
                    ->whereYear("created_at", now()->year)
                    ->sum("grand_total");
            });
        } catch (\Throwable $e) {
            $metrics["db_status"] = "error: " . $e->getMessage();
        }

        $auditLogs = SaasAuditLog::where("target_type", "tenant")
            ->where("target_id", $tenant->id)
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render("SaasAdmin/Tenants/Show", [
            "tenant" => $tenant,
            "metrics" => $metrics,
            "plans" => $plans,
            "auditLogs" => $auditLogs,
            "centralDomain" => env("CENTRAL_DOMAIN", "buildypos.store"),
        ]);
    }

    public function create()
    {
        $plans = Plan::where("is_active", true)->orderBy("price_monthly")->get(["id", "name", "price_monthly", "price_yearly"]);
        return Inertia::render("SaasAdmin/Tenants/Create", [
            "plans" => $plans,
            "centralDomain" => env("CENTRAL_DOMAIN", "buildypos.store"),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            "id" => "required|string|unique:tenants,id|alpha_dash|max:64",
            "name" => "required|string|max:255",
            "email" => "required|email|max:255",
            "password" => "nullable|string|min:8",
            "plan_id" => "nullable|exists:plans,id",
            "duration_days" => "nullable|integer|min:0",
        ]);

        $ownerPassword = $validated["password"] ?: Str::password(12);
        $kasirEmail = "kasir@" . $validated["id"] . ".com";
        $kasirPassword = Str::password(12);

        $tenant = Tenant::create([
            "id" => strtolower($validated["id"]),
            "name" => $validated["name"],
            "email" => $validated["email"],
            "is_active" => true,
        ]);

        $tenant->domains()->create([
            "domain" => $tenant->id,
        ]);

        // Create owner & default kasir in tenant DB
        try {
            $tenant->run(function () use ($validated, $ownerPassword, $kasirEmail, $kasirPassword) {
                $adminRoleId = \App\Models\Role::where("name", "admin")->first()?->id;
                $kasirRoleId = \App\Models\Role::where("name", "kasir")->first()?->id;

                \App\Models\User::firstOrCreate(
                    ["email" => $validated["email"]],
                    [
                        "name" => "Admin " . $validated["name"],
                        "password" => Hash::make($ownerPassword),
                        "role_id" => $adminRoleId,
                    ]
                );

                \App\Models\User::firstOrCreate(
                    ["email" => $kasirEmail],
                    [
                        "name" => "Kasir 1",
                        "password" => Hash::make($kasirPassword),
                        "role_id" => $kasirRoleId,
                        "is_active" => true,
                    ]
                );
            });
        } catch (\Throwable $e) {
            // Tenant created, owner creation can be retried
        }

        // Assign Plan
        $plan = !empty($validated["plan_id"])
            ? Plan::find($validated["plan_id"])
            : Plan::where("price_monthly", 0)->first();

        if ($plan) {
            $days = isset($validated["duration_days"]) && $validated["duration_days"] !== null
                ? (int) $validated["duration_days"]
                : ((float) $plan->price_monthly > 0 ? 30 : 0);

            Subscription::create([
                "tenant_id" => $tenant->id,
                "plan_id" => $plan->id,
                "status" => "active",
                "started_at" => now(),
                "expires_at" => $days > 0 ? now()->addDays($days) : null,
            ]);
        }

        SaasAuditLog::record(
            "tenant.create",
            "Membuat tenant baru {$tenant->name} ({$tenant->id}) dengan paket " . ($plan?->name ?? "None"),
            "tenant",
            $tenant->id
        );

        return redirect()->route("admin.tenants.show", $tenant->id)
            ->with("success", "Tenant {$tenant->name} berhasil dibuat! Password owner: {$ownerPassword}");
    }

    public function edit(Tenant $tenant)
    {
        $tenant->load("domains");
        $subscription = $tenant->currentSubscription()->with("plan")->first();
        $plans = Plan::orderBy("name")->get(["id", "name"]);

        return Inertia::render("SaasAdmin/Tenants/Edit", [
            "tenant" => $tenant,
            "subscription" => $subscription,
            "plans" => $plans,
        ]);
    }

    public function update(Request $request, Tenant $tenant)
    {
        $validated = $request->validate([
            "name" => "required|string|max:255",
            "email" => "required|email|max:255",
            "is_active" => "required|boolean",
            "suspend_reason" => "nullable|string|max:500",
            "plan_id" => "nullable|exists:plans,id",
            "subscription_status" => "nullable|in:active,pending,expired,cancelled",
            "expires_at" => "nullable|date",
        ]);

        $oldEmail = $tenant->email;
        $newEmail = $validated["email"];

        $tenant->update([
            "name" => $validated["name"],
            "email" => $newEmail,
            "is_active" => $validated["is_active"],
            "suspend_reason" => $validated["is_active"] ? null : ($validated["suspend_reason"] ?? $tenant->suspend_reason),
            "suspended_at" => $validated["is_active"] ? null : ($tenant->suspended_at ?? now()),
        ]);

        if ($oldEmail !== $newEmail) {
            $tenant->run(function () use ($oldEmail, $newEmail) {
                \App\Models\User::whereHas("role", fn ($q) => $q->where("name", "admin"))
                    ->where("email", $oldEmail)
                    ->update(["email" => $newEmail]);
            });
        }

        if ($request->filled("plan_id") || $request->filled("subscription_status") || $request->filled("expires_at")) {
            $subscription = $tenant->currentSubscription;
            $subscriptionData = array_filter([
                "plan_id" => $validated["plan_id"] ?? null,
                "status" => $validated["subscription_status"] ?? null,
                "expires_at" => $validated["expires_at"] ?? null,
            ], fn ($value) => $value !== null);

            if ($subscription) {
                $subscription->update($subscriptionData);
            } elseif (!empty($validated["plan_id"])) {
                $tenant->subscriptions()->create(array_merge([
                    "status" => "active",
                    "started_at" => now(),
                ], $subscriptionData));
            }
        }

        SaasAuditLog::record("tenant.update", "Memperbarui data tenant {$tenant->name} ({$tenant->id})", "tenant", $tenant->id);

        return redirect()->route("admin.tenants.show", $tenant->id)->with("success", "Tenant berhasil diperbarui.");
    }

    public function toggleStatus(Request $request, Tenant $tenant)
    {
        $request->validate([
            "reason" => "nullable|string|max:500",
        ]);

        $newActive = !$tenant->is_active;
        $tenant->update([
            "is_active" => $newActive,
            "suspend_reason" => $newActive ? null : ($request->reason ?: "Akun ditangguhkan oleh SaaS Admin."),
            "suspended_at" => $newActive ? null : now(),
        ]);

        SaasAuditLog::record(
            $newActive ? "tenant.activate" : "tenant.suspend",
            $newActive
                ? "Mengaktifkan kembali tenant {$tenant->name} ({$tenant->id})"
                : "Menangguhkan tenant {$tenant->name} ({$tenant->id}). Alasan: " . ($request->reason ?: "-"),
            "tenant",
            $tenant->id
        );

        return redirect()->back()->with("success", $newActive ? "Tenant {$tenant->name} diaktifkan kembali." : "Tenant {$tenant->name} berhasil ditangguhkan.");
    }

    public function extend(Request $request, Tenant $tenant)
    {
        $validated = $request->validate([
            "days" => "required|integer|min:1|max:3650",
            "plan_id" => "nullable|exists:plans,id",
        ]);

        $sub = $tenant->currentSubscription;
        $days = (int) $validated["days"];

        if ($sub) {
            $baseDate = ($sub->expires_at && $sub->expires_at->isFuture()) ? $sub->expires_at : now();
            $update = [
                "status" => "active",
                "expires_at" => $baseDate->copy()->addDays($days),
            ];
            if (!empty($validated["plan_id"])) {
                $update["plan_id"] = $validated["plan_id"];
            }
            $sub->update($update);
        } else {
            $planId = $validated["plan_id"] ?? Plan::orderBy("price_monthly")->first()?->id;
            $sub = $tenant->subscriptions()->create([
                "plan_id" => $planId,
                "status" => "active",
                "started_at" => now(),
                "expires_at" => now()->addDays($days),
            ]);
        }

        SaasAuditLog::record(
            "tenant.extend",
            "Memperpanjang masa aktif tenant {$tenant->name} ({$tenant->id}) sebanyak +{$days} hari (hingga " . $sub->expires_at->format("d M Y") . ")",
            "tenant",
            $tenant->id
        );

        return redirect()->back()->with("success", "Masa aktif {$tenant->name} diperpanjang +{$days} hari hingga " . $sub->expires_at->format("d M Y") . ".");
    }

    public function impersonate(Tenant $tenant)
    {
        $admin = Auth::guard("saas_admin")->user();
        $token = Str::random(64);

        SaasImpersonationToken::create([
            "token" => $token,
            "tenant_id" => $tenant->id,
            "saas_admin_id" => $admin->id,
            "expires_at" => now()->addMinutes(2),
        ]);

        SaasAuditLog::record(
            "tenant.impersonate",
            "Melakukan 1-click impersonate (login as owner) ke tenant {$tenant->name} ({$tenant->id})",
            "tenant",
            $tenant->id
        );

        $domain = $tenant->domains->first()?->domain ?? $tenant->id;
        $centralDomain = env("CENTRAL_DOMAIN", "buildypos.store");
        $url = "https://{$domain}.{$centralDomain}/impersonate/{$token}";

        return Inertia::location($url);
    }

    public function resetPassword(Tenant $tenant)
    {
        $newPassword = Str::password(12);

        $updated = $tenant->run(function () use ($tenant, $newPassword) {
            return \App\Models\User::whereHas("role", fn ($q) => $q->where("name", "admin"))
                ->where("email", $tenant->email)
                ->update(["password" => Hash::make($newPassword)]);
        });

        if (!$updated) {
            return redirect()->back()
                ->with("error", "Akun owner tidak ditemukan di database tenant ini.");
        }

        SaasAuditLog::record("tenant.reset_password", "Mereset password owner tenant {$tenant->name} ({$tenant->id})", "tenant", $tenant->id);

        return redirect()->back()
            ->with("success", "Password owner berhasil direset.")
            ->with("new_password", $newPassword);
    }

    public function destroy(Tenant $tenant)
    {
        $name = $tenant->name;
        $id = $tenant->id;
        $tenant->delete();

        SaasAuditLog::record("tenant.delete", "Menghapus permanen tenant {$name} ({$id})", "tenant", $id);

        return redirect()->route("admin.tenants.index")->with("success", "Tenant {$name} berhasil dihapus.");
    }
}
