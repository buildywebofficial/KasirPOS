<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Idempotency key for offline-created sales pushed via POST /sync/push.
     * Nullable so existing rows are untouched; UNIQUE so a re-pushed batch
     * (same local_id) can be detected and skipped instead of duplicated.
     */
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            if (! Schema::hasColumn('sales', 'uuid')) {
                $table->uuid('uuid')->nullable()->after('invoice_number');
                $table->unique('uuid');
            }
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            if (Schema::hasColumn('sales', 'uuid')) {
                $table->dropUnique(['uuid']);
                $table->dropColumn('uuid');
            }
        });
    }
};
