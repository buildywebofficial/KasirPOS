<?php

namespace App\Http\Controllers\SaasAdmin;

use App\Http\Controllers\Controller;
use App\Models\SaasAuditLog;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $query = SaasAuditLog::latest();

        if ($request->filled("search")) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where("description", "like", "%{$s}%")
                  ->orWhere("admin_name", "like", "%{$s}%")
                  ->orWhere("target_id", "like", "%{$s}%")
                  ->orWhere("action", "like", "%{$s}%");
            });
        }

        if ($request->filled("action") && $request->action !== "all") {
            $query->where("action", $request->action);
        }

        $logs = $query->paginate(20)->withQueryString();
        $actions = SaasAuditLog::select("action")->distinct()->orderBy("action")->pluck("action");

        return Inertia::render("SaasAdmin/AuditLogs/Index", [
            "logs" => $logs,
            "actions" => $actions,
            "filters" => $request->only(["search", "action"]),
        ]);
    }
}
