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
            // Allow SaaS admin impersonation endpoint even on suspended tenant
            if ($request->is("impersonate/*")) {
                return $next($request);
            }

            return response()->view("errors.suspended", [
                "tenant" => $tenant,
                "reason" => $tenant->suspend_reason ?: "Akun toko ini sedang ditangguhkan sementara oleh administrator.",
            ], 403);
        }

        return $next($request);
    }
}
