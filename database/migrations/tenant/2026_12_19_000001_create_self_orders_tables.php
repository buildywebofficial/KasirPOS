<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('self_orders')) {
            Schema::create('self_orders', function (Blueprint $table) {
                $table->id();
                $table->string('order_code', 32)->unique();
                $table->unsignedBigInteger('table_id')->nullable()->index();
                $table->string('table_name', 64)->nullable();
                $table->string('order_type', 24)->default('dine_in'); // dine_in | takeaway
                $table->string('customer_name', 120);
                $table->string('customer_phone', 40)->nullable();
                $table->text('notes')->nullable();
                $table->decimal('subtotal', 15, 2)->default(0);
                $table->decimal('tax', 15, 2)->default(0);
                $table->decimal('total', 15, 2)->default(0);
                $table->string('status', 24)->default('pending')->index(); // pending | accepted | rejected | cancelled
                $table->string('reject_reason', 255)->nullable();
                $table->unsignedBigInteger('sale_id')->nullable()->index();
                $table->unsignedBigInteger('processed_by')->nullable();
                $table->timestamp('processed_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('self_order_items')) {
            Schema::create('self_order_items', function (Blueprint $table) {
                $table->id();
                $table->foreignId('self_order_id')->constrained('self_orders')->cascadeOnDelete();
                $table->unsignedBigInteger('product_id')->index();
                $table->unsignedBigInteger('product_variant_id')->nullable();
                $table->string('product_name', 200);
                $table->string('variant_name', 120)->nullable();
                $table->integer('quantity')->default(1);
                $table->decimal('unit_price', 15, 2)->default(0);
                $table->decimal('cost_price', 15, 2)->default(0);
                $table->decimal('subtotal', 15, 2)->default(0);
                $table->json('modifiers')->nullable();
                $table->string('notes', 255)->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('self_order_items');
        Schema::dropIfExists('self_orders');
    }
};
