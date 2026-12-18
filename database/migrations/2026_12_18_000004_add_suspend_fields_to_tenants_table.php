<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table("tenants", function (Blueprint $table) {
            if (!Schema::hasColumn("tenants", "suspend_reason")) {
                $table->text("suspend_reason")->nullable()->after("is_active");
            }
            if (!Schema::hasColumn("tenants", "suspended_at")) {
                $table->timestamp("suspended_at")->nullable()->after("suspend_reason");
            }
        });
    }

    public function down(): void
    {
        Schema::table("tenants", function (Blueprint $table) {
            $table->dropColumn(["suspend_reason", "suspended_at"]);
        });
    }
};
