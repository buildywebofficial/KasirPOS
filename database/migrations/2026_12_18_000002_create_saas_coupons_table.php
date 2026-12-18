<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create("saas_coupons", function (Blueprint $table) {
            $table->id();
            $table->string("code", 50)->unique();
            $table->string("name");
            $table->enum("type", ["percent", "fixed"])->default("percent");
            $table->decimal("value", 12, 2);
            $table->unsignedInteger("max_uses")->nullable();
            $table->unsignedInteger("used_count")->default(0);
            $table->decimal("min_amount", 12, 2)->default(0);
            $table->json("applicable_plan_ids")->nullable();
            $table->timestamp("starts_at")->nullable();
            $table->timestamp("expires_at")->nullable();
            $table->boolean("is_active")->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists("saas_coupons");
    }
};
