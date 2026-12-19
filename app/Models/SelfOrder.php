<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class SelfOrder extends Model
{
    protected $fillable = [
        'order_code',
        'table_id',
        'table_name',
        'order_type',
        'customer_name',
        'customer_phone',
        'notes',
        'subtotal',
        'tax',
        'total',
        'status',
        'reject_reason',
        'sale_id',
        'processed_by',
        'processed_at',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'tax' => 'decimal:2',
        'total' => 'decimal:2',
        'processed_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(SelfOrderItem::class);
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(Table::class);
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public static function generateOrderCode(): string
    {
        do {
            $code = 'QR-' . now()->format('ymd') . '-' . strtoupper(Str::random(4));
        } while (self::where('order_code', $code)->exists());

        return $code;
    }
}
