<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckTenantActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $tenant = tenant();

        if ($tenant && !$tenant->is_active) {
            if ($request->is("impersonate/*")) {
                return $next($request);
            }

            $reason = $tenant->suspend_reason ?: "Akun toko ini sedang ditangguhkan sementara oleh administrator.";

            if ($request->expectsJson() || $request->is("api/*")) {
                return response()->json([
                    "message" => "Toko ditangguhkan: " . $reason,
                    "code" => "TENANT_SUSPENDED",
                ], 403);
            }

            return response()->view("errors.suspended", [
                "tenant" => $tenant,
                "reason" => $reason,
            ], 403);
        }

        return $next($request);
    }
}
