<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create("saas_impersonation_tokens", function (Blueprint $table) {
            $table->id();
            $table->string("token", 80)->unique();
            $table->string("tenant_id")->index();
            $table->unsignedBigInteger("saas_admin_id");
            $table->timestamp("expires_at");
            $table->timestamp("used_at")->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists("saas_impersonation_tokens");
    }
};
