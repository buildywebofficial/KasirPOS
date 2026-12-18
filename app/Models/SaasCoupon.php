<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaasCoupon extends Model
{
    protected $connection = "mysql";

    protected $fillable = [
        "code",
        "name",
        "type",
        "value",
        "max_uses",
        "used_count",
        "min_amount",
        "applicable_plan_ids",
        "starts_at",
        "expires_at",
        "is_active",
    ];

    protected $casts = [
        "value" => "decimal:2",
        "min_amount" => "decimal:2",
        "applicable_plan_ids" => "array",
        "starts_at" => "datetime",
        "expires_at" => "datetime",
        "is_active" => "boolean",
    ];

    public function isValidFor(?int $planId = null, float $amount = 0): bool
    {
        if (!$this->is_active) return false;
        if ($this->starts_at && now()->lt($this->starts_at)) return false;
        if ($this->expires_at && now()->gt($this->expires_at)) return false;
        if ($this->max_uses !== null && $this->used_count >= $this->max_uses) return false;
        if ($amount < (float) $this->min_amount) return false;
        if ($planId && !empty($this->applicable_plan_ids) && !in_array($planId, $this->applicable_plan_ids)) {
            return false;
        }
        return true;
    }

    public function calculateDiscount(float $amount): float
    {
        if ($this->type === "percent") {
            return min($amount, round($amount * ((float) $this->value / 100), 2));
        }
        return min($amount, (float) $this->value);
    }
}
