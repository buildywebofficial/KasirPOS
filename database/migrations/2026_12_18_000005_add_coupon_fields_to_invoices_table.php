<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table("invoices", function (Blueprint $table) {
            if (!Schema::hasColumn("invoices", "coupon_code")) {
                $table->string("coupon_code", 50)->nullable()->after("amount");
            }
            if (!Schema::hasColumn("invoices", "discount_amount")) {
                $table->decimal("discount_amount", 12, 2)->default(0)->after("coupon_code");
            }
        });
    }

    public function down(): void
    {
        Schema::table("invoices", function (Blueprint $table) {
            $table->dropColumn(["coupon_code", "discount_amount"]);
        });
    }
};
