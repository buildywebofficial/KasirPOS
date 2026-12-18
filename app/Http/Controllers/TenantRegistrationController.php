<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use App\Models\Role;
use App\Models\SaasAuditLog;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TenantRegistrationController extends Controller
{
    private const RESERVED_SUBDOMAINS = [
        "www", "admin", "adminkita", "api", "app", "mail", "smtp", "ftp",
        "download", "devtest", "billing", "support", "status", "root", "help",
        "docs", "blog", "cdn", "static", "assets", "buildypos", "pos",
    ];

    public function create(Request $request)
    {
        $a = random_int(2, 9);
        $b = random_int(2, 9);
        $request->session()->put("register_captcha_answer", $a + $b);

        return Inertia::render("Tenant/Register", [
            "captchaQuestion" => "Berapa hasil {$a} + {$b}?",
        ]);
    }

    public function store(Request $request)
    {
        // Honeypot check (silent bot trap)
        if ($request->filled("website")) {
            return redirect()->back()->withErrors(["store_name" => "Permintaan tidak valid."]);
        }

        $expectedCaptcha = $request->session()->pull("register_captcha_answer");

        $request->merge([
            "subdomain" => strtolower(trim((string) $request->input("subdomain"))),
        ]);

        $validated = $request->validate([
            "store_name" => "required|string|max:255",
            "subdomain" => [
                "required",
                "string",
                "min:3",
                "max:64",
                "alpha_dash",
                "unique:tenants,id",
                Rule::notIn(self::RESERVED_SUBDOMAINS),
            ],
            "email" => "required|email|max:255",
            "password" => "required|string|min:8",
            "captcha_answer" => "required|integer",
        ], [
            "subdomain.not_in" => "Subdomain tersebut dicadangkan oleh sistem. Silakan pilih nama lain.",
        ]);

        if ($expectedCaptcha === null || (int) $validated["captcha_answer"] !== (int) $expectedCaptcha) {
            // Regenerate new captcha for retry
            $a = random_int(2, 9);
            $b = random_int(2, 9);
            $request->session()->put("register_captcha_answer", $a + $b);

            return redirect()->back()
                ->withInput($request->except(["password", "captcha_answer"]))
                ->withErrors(["captcha_answer" => "Jawaban verifikasi salah. Silakan coba lagi."]);
        }

        $tenant = Tenant::create([
            "id" => $validated["subdomain"],
            "name" => $validated["store_name"],
            "email" => $validated["email"],
            "is_active" => true,
        ]);

        $tenant->domains()->create([
            "domain" => $validated["subdomain"],
        ]);

        $kasirEmail = "kasir@" . $validated["subdomain"] . ".com";
        $kasirPassword = Str::password(12);

        $tenant->run(function () use ($validated, $kasirEmail, $kasirPassword) {
            User::create([
                "name" => "Admin " . $validated["store_name"],
                "email" => $validated["email"],
                "password" => Hash::make($validated["password"]),
                "role_id" => Role::where("name", "admin")->first()?->id,
            ]);

            User::create([
                "name" => "Kasir 1",
                "email" => $kasirEmail,
                "password" => Hash::make($kasirPassword),
                "role_id" => Role::where("name", "kasir")->first()?->id,
                "is_active" => true,
            ]);
        });

        $freePlan = Plan::where("price_monthly", 0)->first();
        if (!$freePlan) {
            $freePlan = Plan::create([
                "name" => "Free Plan",
                "description" => "Paket dasar gratis.",
                "price_monthly" => 0,
                "price_yearly" => 0,
                "features" => [
                    "pos", "inventory", "customers", "reports", "settings",
                    "barcodes", "user-management",
                ],
                "limits" => ["max_products" => 50, "max_users" => 3, "max_warehouses" => 1],
                "is_active" => true,
            ]);
        }

        Subscription::create([
            "tenant_id" => $tenant->id,
            "plan_id" => $freePlan->id,
            "status" => "active",
            "is_yearly" => false,
            "started_at" => now(),
            "expires_at" => null,
        ]);

        SaasAuditLog::record(
            "tenant.self_register",
            "Registrasi toko mandiri baru: " . $tenant->name . " (" . $tenant->id . ")",
            "tenant",
            $tenant->id
        );

        $tenantUrl = "https://" . $validated["subdomain"] . "." . env("CENTRAL_DOMAIN", "buildypos.store") . "/login";

        return Inertia::render("Tenant/RegisterSuccess", [
            "url" => $tenantUrl,
            "kasirEmail" => $kasirEmail,
            "kasirPassword" => $kasirPassword,
        ]);
    }
}
