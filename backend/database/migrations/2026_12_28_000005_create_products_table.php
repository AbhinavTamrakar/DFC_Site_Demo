<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->string('slug', 120)->unique();
            $table->string('name', 160);
            $table->string('category', 32)->index();
            $table->unsignedInteger('price');
            $table->string('currency', 3)->default('NPR');
            $table->string('image_url', 255);
            $table->string('image_alt', 255);
            $table->text('description');
            $table->json('details');
            $table->json('sizes');
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('featured')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);

            $table->index(['category', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
