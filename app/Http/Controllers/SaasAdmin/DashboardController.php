<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\SaasAuditLog;
use App\Models\SaasCoupon;
use App\Models\Subscription;
use App\Models\Tenant;
use Carbon\Carbon;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $totalTenants = Tenant::count();
        $activeTenants = Tenant::where("is_active", true)->count();
        $suspendedTenants = Tenant::where("is_active", false)->count();

        $activeSubscriptions = Subscription::with("plan")
            ->where("status", "active")
            ->get();

        $mrr = $activeSubscriptions->sum(function ($sub) {
            if (!$sub->plan) return 0;
            if ($sub->is_yearly && $sub->plan->price_yearly > 0) {
                return round(((float) $sub->plan->price_yearly) / 12, 2);
            }
            return (float) $sub->plan->price_monthly;
        });

        $totalRevenue = (float) Invoice::where("status", "paid")->sum("amount");
        $monthlyRevenue = (float) Invoice::where("status", "paid")
            ->whereMonth("paid_at", now()->month)
            ->whereYear("paid_at", now()->year)
            ->sum("amount");

        $pendingSubscriptions = Subscription::with(["tenant", "plan", "invoices"])
            ->where("status", "pending")
            ->latest()
            ->take(5)
            ->get();

        $pendingCount = Subscription::where("status", "pending")->count();

        $expiringSoon = Subscription::with(["tenant", "plan"])
            ->where("status", "active")
            ->whereNotNull("expires_at")
            ->whereBetween("expires_at", [now(), now()->addDays(7)])
            ->orderBy("expires_at")
            ->take(8)
            ->get();

        // 6-month revenue & tenant growth series
        $months = [];
        $revenueSeries = [];
        $tenantSeries = [];
        for ($i = 5; $i >= 0; $i--) {
            $dt = Carbon::now()->subMonths($i);
            $months[] = $dt->format("M Y");
            $revenueSeries[] = (float) Invoice::where("status", "paid")
                ->whereMonth("paid_at", $dt->month)
                ->whereYear("paid_at", $dt->year)
                ->sum("amount");
            $tenantSeries[] = Tenant::whereMonth("created_at", $dt->month)
                ->whereYear("created_at", $dt->year)
                ->count();
        }

        // Plan distribution
        $planDistribution = Plan::withCount([
            "subscriptions as active_count" => fn ($q) => $q->where("status", "active")
        ])->get()->map(fn ($p) => [
            "name" => $p->name,
            "count" => $p->active_count,
        ]);

        $recentLogs = SaasAuditLog::latest()->take(8)->get();
        $activeCouponsCount = SaasCoupon::where("is_active", true)->count();

        return Inertia::render("SaasAdmin/Dashboard", [
            "stats" => [
                "totalTenants" => $totalTenants,
                "activeTenants" => $activeTenants,
                "suspendedTenants" => $suspendedTenants,
                "mrr" => $mrr,
                "totalRevenue" => $totalRevenue,
                "monthlyRevenue" => $monthlyRevenue,
                "pendingCount" => $pendingCount,
                "expiringCount" => $expiringSoon->count(),
                "activeCouponsCount" => $activeCouponsCount,
            ],
            "charts" => [
                "months" => $months,
                "revenue" => $revenueSeries,
                "tenants" => $tenantSeries,
                "plans" => $planDistribution,
            ],
            "pendingSubscriptions" => $pendingSubscriptions,
            "expiringSoon" => $expiringSoon,
            "recentLogs" => $recentLogs,
        ]);
    }
}
