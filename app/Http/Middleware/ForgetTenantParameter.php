<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Tenants are identified from the Host header (subdomain), but the tenant
 * routes are registered on a wildcard domain "{tenant}.CENTRAL_DOMAIN".
 * That wildcard leaves a leftover "tenant" route parameter which Laravel
 * would otherwise inject as a positional argument into every controller
 * method, breaking any method that uses route-model binding.
 *
 * We drop the parameter here, right after tenancy has been initialized.
 * URL generation still works because TenancyServiceProvider registers
 * URL::defaults(['tenant' => tenant('id')]).
 */
class ForgetTenantParameter
{
    public function handle(Request $request, Closure $next): Response
    {
        $route = $request->route();

        if ($route && $route->hasParameter('tenant')) {
            $route->forgetParameter('tenant');
        }

        return $next($request);
    }
}
