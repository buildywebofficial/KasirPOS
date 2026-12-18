<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class SaasAuditLog extends Model
{
    protected $connection = "mysql";

    protected $fillable = [
        "saas_admin_id",
        "admin_name",
        "action",
        "target_type",
        "target_id",
        "description",
        "metadata",
        "ip_address",
    ];

    protected $casts = [
        "metadata" => "array",
    ];

    public static function record(
        string $action,
        string $description,
        ?string $targetType = null,
        ?string $targetId = null,
        array $metadata = []
    ): self {
        $admin = Auth::guard("saas_admin")->user();

        return self::create([
            "saas_admin_id" => $admin?->id,
            "admin_name" => $admin?->name ?? "System",
            "action" => $action,
            "target_type" => $targetType,
            "target_id" => $targetId,
            "description" => $description,
            "metadata" => empty($metadata) ? null : $metadata,
            "ip_address" => request()?->ip(),
        ]);
    }
}
