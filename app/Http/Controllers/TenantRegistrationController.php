<?php

namespace App\Http\Controllers;

use App\Jobs\ProvisionTenantJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
        if ($request->filled("website")) {
            return response()->json(["message" => "Permintaan tidak valid."], 422);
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
            "subdomain.unique" => "Subdomain ini sudah digunakan toko lain. Silakan pilih nama lain.",
        ]);

        if ($expectedCaptcha === null || (int) $validated["captcha_answer"] !== (int) $expectedCaptcha) {
            $a = random_int(2, 9);
            $b = random_int(2, 9);
            $request->session()->put("register_captcha_answer", $a + $b);

            if ($request->expectsJson()) {
                return response()->json([
                    "errors" => ["captcha_answer" => ["Jawaban verifikasi salah. Silakan coba lagi."]],
                    "captchaQuestion" => "Berapa hasil {$a} + {$b}?",
                ], 422);
            }

            return redirect()->back()
                ->withInput($request->except(["password", "captcha_answer"]))
                ->withErrors(["captcha_answer" => "Jawaban verifikasi salah. Silakan coba lagi."]);
        }

        $provisioningId = (string) Str::uuid();
        Cache::put(
            ProvisionTenantJob::cacheKey($provisioningId),
            ProvisionTenantJob::initialState($validated["store_name"], $validated["subdomain"]),
            now()->addMinutes(30)
        );

        ProvisionTenantJob::dispatch(
            $provisioningId,
            $validated["store_name"],
            $validated["subdomain"],
            $validated["email"],
            Hash::make($validated["password"])
        );

        return response()->json([
            "provisioning_id" => $provisioningId,
            "status_url" => route("tenant.register.status", ["id" => $provisioningId]),
        ]);
    }

    public function status(string $id)
    {
        $state = Cache::get(ProvisionTenantJob::cacheKey($id));
        if (!$state) {
            return response()->json([
                "status" => "failed",
                "error" => "Sesi pembuatan toko tidak ditemukan atau sudah kadaluarsa.",
            ], 404);
        }

        return response()->json($state);
    }
}
