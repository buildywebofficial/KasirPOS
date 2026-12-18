<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaasImpersonationToken extends Model
{
    protected $connection = "mysql";

    protected $fillable = [
        "token",
        "tenant_id",
        "saas_admin_id",
        "expires_at",
        "used_at",
    ];

    protected $casts = [
        "expires_at" => "datetime",
        "used_at" => "datetime",
    ];
}
