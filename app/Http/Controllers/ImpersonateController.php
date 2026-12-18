<?php

namespace App\Http\Controllers;

use App\Models\SaasImpersonationToken;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class ImpersonateController extends Controller
{
    public function handle(string $token)
    {
        $tenant = tenant();
        if (!$tenant) {
            abort(404);
        }

        // Atomic single-use claim: MySQL row-locks during UPDATE WHERE used_at IS NULL.
        // Only 1 concurrent request can ever get $claimed === 1.
        $claimed = SaasImpersonationToken::on("mysql")
            ->where("token", $token)
            ->where("tenant_id", $tenant->id)
            ->whereNull("used_at")
            ->where("expires_at", ">", now())
            ->update(["used_at" => now()]);

        if ($claimed !== 1) {
            return redirect()->route("login")->with("error", "Token impersonate tidak valid, sudah digunakan, atau kadaluarsa.");
        }

        $record = SaasImpersonationToken::on("mysql")->where("token", $token)->first();

        $adminUser = User::whereHas("role", fn ($q) => $q->where("name", "admin"))
            ->where("email", $tenant->email)
            ->first()
            ?? User::whereHas("role", fn ($q) => $q->where("name", "admin"))->first()
            ?? User::first();

        if (!$adminUser) {
            return redirect()->route("login")->with("error", "Tidak ada user di database toko ini.");
        }

        Auth::login($adminUser);
        request()->session()->regenerate();
        request()->session()->put("impersonated_by_saas_admin", $record?->saas_admin_id);

        return redirect()->route("dashboard")->with("success", "Berhasil masuk sebagai {$adminUser->name} (Mode SaaS Admin).");
    }
}
