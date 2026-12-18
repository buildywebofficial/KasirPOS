<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create("saas_audit_logs", function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger("saas_admin_id")->nullable()->index();
            $table->string("admin_name")->default("System");
            $table->string("action", 100)->index();
            $table->string("target_type", 50)->nullable()->index();
            $table->string("target_id", 100)->nullable()->index();
            $table->text("description");
            $table->json("metadata")->nullable();
            $table->string("ip_address", 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists("saas_audit_logs");
    }
};
