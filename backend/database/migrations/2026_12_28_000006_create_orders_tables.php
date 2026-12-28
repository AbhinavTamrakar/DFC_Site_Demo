<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 32)->unique();
            $table->string('status', 24)->default('confirmed');
            $table->string('payment_method', 16);
            $table->string('payment_status', 16);
            $table->boolean('payment_is_demo')->default(true);
            $table->unsignedInteger('subtotal');
            $table->unsignedInteger('delivery_fee');
            $table->unsignedInteger('total');
            $table->string('currency', 3)->default('NPR');

            $table->string('customer_full_name', 120);
            $table->string('customer_phone', 10)->index();
            $table->string('customer_email', 254)->nullable();

            $table->string('province', 120);
            $table->string('district', 120);
            $table->string('city', 120);
            $table->string('area', 255);
            $table->string('landmark', 255)->nullable();
            $table->string('delivery_zone', 32);

            // Only the SHA-256 hash of the tracking token is stored.
            $table->char('tracking_token_hash', 64)->nullable()->index();
            $table->dateTime('tracking_token_expires_at')->nullable();

            // created_at is exposed as placedAt and updated_at as updatedAt.
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('product_id', 64)->index();
            $table->string('product_slug', 120);
            $table->string('product_name', 160);
            $table->string('image_url', 255);
            $table->string('size', 16);
            $table->unsignedSmallInteger('quantity');
            $table->unsignedInteger('unit_price');
            $table->unsignedInteger('line_total');
        });

        Schema::create('order_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('status', 24);
            $table->string('message', 255);
            $table->dateTime('occurred_at');

            $table->index(['order_id', 'occurred_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_events');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
