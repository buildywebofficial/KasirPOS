<?php

use App\Http\Controllers\SaasAdmin\AuditLogController;
use App\Http\Controllers\SaasAdmin\AuthController;
use App\Http\Controllers\SaasAdmin\BroadcastController;
use App\Http\Controllers\SaasAdmin\ChangelogController;
use App\Http\Controllers\SaasAdmin\CouponController;
use App\Http\Controllers\SaasAdmin\DashboardController;
use App\Http\Controllers\SaasAdmin\FeatureController;
use App\Http\Controllers\SaasAdmin\NotificationController;
use App\Http\Controllers\SaasAdmin\PlanController;
use App\Http\Controllers\SaasAdmin\SettingController;
use App\Http\Controllers\SaasAdmin\SubscriptionController;
use App\Http\Controllers\SaasAdmin\TenantController;
use App\Http\Controllers\TenantRegistrationController;
use App\Http\Controllers\WebhookController;
use App\Models\Plan;
use App\Models\Tenant;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get("/", function () {
    $plans = Plan::where("is_active", true)->orderBy("price_monthly")->get();
    $tenantsCount = Tenant::where("is_active", true)->count();

    return Inertia::render("Welcome", [
        "plans" => $plans,
        "tenantsCount" => $tenantsCount,
        "centralDomain" => env("CENTRAL_DOMAIN", "buildypos.store"),
        "adminDomain" => env("ADMIN_DOMAIN", "adminkita." . env("CENTRAL_DOMAIN", "buildypos.store")),
    ]);
})->name("home");

Route::post("/webhooks/midtrans", [WebhookController::class, "midtrans"])
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class]);

Route::get("/register-store", [TenantRegistrationController::class, "create"])->name("tenant.register.create");
Route::post("/register-store", [TenantRegistrationController::class, "store"])->middleware("throttle:5,10")->name("tenant.register.store");
Route::get("/register-store/status/{id}", [TenantRegistrationController::class, "status"])->middleware("throttle:60,1")->name("tenant.register.status");

$adminDomain = env("ADMIN_DOMAIN", "adminkita." . env("CENTRAL_DOMAIN", "buildypos.store"));

Route::domain($adminDomain)->name("admin.")->group(function () {
    Route::get("/", function () {
        return redirect()->route("admin.dashboard");
    });

    Route::get("login", [AuthController::class, "showLoginForm"])->name("login");
    Route::post("login", [AuthController::class, "login"]);
    Route::post("logout", [AuthController::class, "logout"])->name("logout");

    Route::middleware("saas_admin.auth")->group(function () {
        Route::get("/dashboard", [DashboardController::class, "index"])->name("dashboard");

        // Tenants (with Show, Impersonate, Suspend/Activate, Extend, Reset Password)
        Route::resource("/tenants", TenantController::class);
        Route::post("/tenants/{tenant}/reset-password", [TenantController::class, "resetPassword"])->name("tenants.reset-password");
        Route::post("/tenants/{tenant}/toggle-status", [TenantController::class, "toggleStatus"])->name("tenants.toggle-status");
        Route::post("/tenants/{tenant}/extend", [TenantController::class, "extend"])->name("tenants.extend");
        Route::post("/tenants/{tenant}/impersonate", [TenantController::class, "impersonate"])->name("tenants.impersonate");

        // Features
        Route::get("/features", [FeatureController::class, "index"])->name("features.index");
        Route::post("/features/toggle", [FeatureController::class, "toggle"])->name("features.toggle");

        // Plans
        Route::resource("/plans", PlanController::class);

        // Subscriptions
        Route::resource("/subscriptions", SubscriptionController::class)->only(["index", "show"]);
        Route::post("/subscriptions/{id}/approve", [SubscriptionController::class, "approve"])->name("subscriptions.approve");
        Route::post("/subscriptions/{id}/reject", [SubscriptionController::class, "reject"])->name("subscriptions.reject");

        // Coupons / Promo Codes
        Route::get("/coupons", [CouponController::class, "index"])->name("coupons.index");
        Route::post("/coupons", [CouponController::class, "store"])->name("coupons.store");
        Route::put("/coupons/{coupon}", [CouponController::class, "update"])->name("coupons.update");
        Route::post("/coupons/{coupon}/toggle", [CouponController::class, "toggle"])->name("coupons.toggle");
        Route::delete("/coupons/{coupon}", [CouponController::class, "destroy"])->name("coupons.destroy");

        // Audit Logs
        Route::get("/audit-logs", [AuditLogController::class, "index"])->name("audit-logs.index");

        // Broadcast
        Route::get("/broadcast", [BroadcastController::class, "index"])->name("broadcast.index");
        Route::post("/broadcast", [BroadcastController::class, "store"])->name("broadcast.store");

        // Notifications
        Route::post("/notifications/{id}/read", [NotificationController::class, "read"])->name("notifications.read");
        Route::post("/notifications/read-all", [NotificationController::class, "readAll"])->name("notifications.read-all");

        // Settings & Changelog
        Route::get("/settings", [SettingController::class, "index"])->name("settings.index");
        Route::post("/settings", [SettingController::class, "store"])->name("settings.store");
        Route::get("/changelog", [ChangelogController::class, "index"])->name("changelog.index");
    });
});
