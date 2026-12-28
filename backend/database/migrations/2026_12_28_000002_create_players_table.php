<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('players', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->string('slug', 80)->unique();
            $table->string('name', 160);
            $table->string('role', 32);
            // Only populated where the club has confirmed the detail.
            $table->string('position', 64)->nullable();
            $table->unsignedSmallInteger('birth_year')->nullable();
            $table->string('birthplace', 160)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0)->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('players');
    }
};
